import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Business from '../models/Business.mongo';
import Place from '../models/Place.mongo';

dotenv.config();

async function main() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/damascus_tour_guide');
  const demoShopEmails = [
    'market.damascus@example.com',
    'oldcity.market@example.com',
    'handcraft.damascus@example.com',
  ];
  const businesses = await Business.find({
    email: { $in: demoShopEmails },
    category: 'shop',
    status: 'approved',
    isVerified: true,
  }).lean();
  let updated = 0;
  for (const business of businesses) {
    if (!business.placeId) continue;
    const catalog = Array.isArray(business.serviceDetails?.catalog) ? business.serviceDetails.catalog : [];
    await Place.updateOne(
      { _id: business.placeId },
      {
        $set: {
          serviceDetails: { ...(business.serviceDetails || {}), catalog },
          isProviderBusiness: true,
          isActive: true,
          bookingEnabled: true,
          dataVerificationStatus: 'unverified',
        },
      },
    );
    const namesByEmail: Record<string, { nameAr: string; nameEn: string; addressAr: string; addressEn: string; primary: string }> = {
      'market.damascus@example.com': { nameAr: 'متجر تجريبي للإكسسوارات الدمشقية', nameEn: 'Demo Damascene Accessories Shop', addressAr: 'دمشق (موقع تجريبي)', addressEn: 'Damascus (demo location)', primary: 'كتالوج تجريبي لإكسسوارات مستوحاة من الحرف الدمشقية.' },
      'oldcity.market@example.com': { nameAr: 'متجر تجريبي للهدايا والتحف', nameEn: 'Demo Gifts and Souvenirs Shop', addressAr: 'دمشق (موقع تجريبي)', addressEn: 'Damascus (demo location)', primary: 'كتالوج تجريبي للهدايا والتحف التذكارية.' },
      'handcraft.damascus@example.com': { nameAr: 'متجر تجريبي للمجوهرات الفضية والنقش', nameEn: 'Demo Silver Jewelry and Engraving Shop', addressAr: 'دمشق (موقع تجريبي)', addressEn: 'Damascus (demo location)', primary: 'كتالوج تجريبي للمجوهرات الفضية وخيارات النقش.' },
    };
    const names = namesByEmail[business.email || ''];
    if (names) {
      await Business.updateOne({ _id: business._id }, { $set: names });
      await Place.updateOne({ _id: business.placeId }, { $set: names });
    }
    const serviceDetails = { ...(business.serviceDetails || {}) };
    if (namesByEmail[business.email || '']) {
      serviceDetails.primary = namesByEmail[business.email || ''].primary;
      await Business.updateOne({ _id: business._id }, { $set: { serviceDetails } });
      await Place.updateOne({ _id: business.placeId }, { $set: { serviceDetails } });
    }
    updated += 1;
  }
  console.log(JSON.stringify({ updated }));
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
