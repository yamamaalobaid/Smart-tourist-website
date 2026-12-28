import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Business from '../models/Business.mongo';
import Place from '../models/Place.mongo';
import ReferenceData from '../models/ReferenceData.mongo';

dotenv.config();

const shopDirectory = [
  {
    nameAr: 'فضيات دمشق القديمة',
    nameEn: 'Old Damascus Silverware',
    addressAr: 'العمارّة الجوانية، دمشق القديمة',
    addressEn: 'Al-Amara Al-Jouaniya, Old Damascus',
    descriptionAr: 'متجر للمشغولات الفضية في العمارّة الجوانية.',
    descriptionEn: 'A silverware shop in Al-Amara Al-Jouaniya.',
    contactPhone: '+963 11 5450465',
    otherPhones: ['+963 944 730896'],
    sourceUrl: 'https://lovedamascus.com/en/what-to-see/jewelry/al-amara-al-jouaniya/008jy001/old-damascus-silverware',
  },
  {
    nameAr: 'مجوهرات سامر أنطون كزح',
    nameEn: 'Samer Antoun Kozah',
    addressAr: 'باب توما، طلعة الفضة، دمشق',
    addressEn: 'Bab Touma, Talea Al-Fadda Avenue, Damascus',
    descriptionAr: 'مجوهرات فضية وأعمال فنية من غاليري كزح.',
    descriptionEn: 'Silver jewelry and artworks from Kozah Gallery.',
    contactPhone: '+963 944 441644',
    otherPhones: ['+963 11 5434599', '+963 11 5410900'],
    website: 'https://kozah.com/',
    sourceUrl: 'https://lovedamascus.com/en/what-to-see/jewelry/bab-touma/001jy001/samer-antoun-kozah',
  },
  {
    nameAr: 'مجوهرات ستيفان',
    nameEn: 'Stephan Jewelry',
    addressAr: 'الحريقة، دمشق القديمة',
    addressEn: 'Al-Harika, Old Damascus',
    descriptionAr: 'مجوهرات ذهبية مصنوعة يدوياً.',
    descriptionEn: 'Handcrafted gold jewelry.',
    contactPhone: '+963 11 2214294',
    sourceUrl: 'https://lovedamascus.com/en/what-to-see/jewelry/al-harika/005jy036/stephan-jewelry',
  },
  {
    nameAr: 'جورج وجوزيف عبيد',
    nameEn: 'George & Joseph Obeid',
    addressAr: 'سوق الصاغة القديم، بجوار الجامع الأموي، دمشق',
    addressEn: 'The Old Jewellery Market, beside the Umayyad Mosque, Damascus',
    descriptionAr: 'مجوهرات ذهبية وفضية، وأعمال نحاسية وفسيفساء وصور بالأبيض والأسود للمدينة القديمة.',
    descriptionEn: 'Gold and silver jewelry, brassware, mosaic, and black-and-white photographs of the Old City.',
    contactPhone: '+963 11 2223145',
    otherPhones: ['+963 933 229364'],
    sourceUrl: 'https://lovedamascus.com/en/what-to-see/jewelry/al-hamidiya/007jy026/george-(and)-joseph-obeid',
  },
];

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.CONFIRM_SHOP_DIRECTORY_SYNC !== 'yes') {
    throw new Error('Set CONFIRM_SHOP_DIRECTORY_SYNC=yes to update the production shop directory.');
  }

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/damascus_tour_guide');
  const demoEmails = [
    'hotel.daralsham@example.com',
    'restaurant.yasmin@example.com',
    'taxi.sham@example.com',
    'guide.damascus@example.com',
    'transport.barada@example.com',
    'luggage.damascus@example.com',
    'cars.sham@example.com',
    'market.damascus@example.com',
    'oldcity.market@example.com',
    'handcraft.damascus@example.com',
    'demo.hotel@damascus.test',
    'demo.restaurant@damascus.test',
    'demo.taxi@damascus.test',
    'demo.guide@damascus.test',
    'demo.transport@damascus.test',
  ];
  const demoBusinesses = await Business.find({
    $or: [{ email: { $in: demoEmails } }, { email: /@damascus\.com$/i }],
  }).select('_id').lean();
  const demoBusinessIds = demoBusinesses.map((business) => business._id);
  if (demoBusinessIds.length) {
    await Place.updateMany(
      { providerBusinessId: { $in: demoBusinessIds } },
      {
        $set: { isActive: false, bookingEnabled: false },
        $unset: {
          paymentQrImage: '',
          'serviceDetails.paymentApp': '',
          'serviceDetails.paymentAccount': '',
          'serviceDetails.paymentNote': '',
          'serviceDetails.catalog': '',
        },
      },
    );
  }
  await Business.updateMany(
    { _id: { $in: demoBusinessIds } },
    { $set: { status: 'rejected', isVerified: false, rejectionReason: 'Provider account requires registration and business-owner verification.' } },
  );
  await ReferenceData.updateMany(
    {
      type: 'shopping',
      key: { $in: ['damascus-crafts', 'damascus-sweets', 'damascus-souvenirs', 'oldcity-souvenirs', 'oldcity-embroidered', 'silver-jewelry', 'damascus-soap'] },
    },
    { $set: { isActive: false } },
  );

  for (const shop of shopDirectory) {
    const {
      sourceUrl,
      otherPhones,
      ...placeFields
    } = shop;
    await Place.findOneAndUpdate(
      { nameEn: shop.nameEn },
      {
        $set: {
          ...placeFields,
          category: 'shop',
          serviceDetails: { primary: shop.descriptionAr, otherPhones },
          isActive: true,
          isAdminManaged: true,
          isProviderBusiness: false,
          bookingEnabled: false,
          averageRating: 0,
          totalReviews: 0,
          dataSource: 'Lovedamascus directory',
          dataSourceUrl: sourceUrl,
          dataVerificationStatus: 'unverified',
        },
        $unset: {
          providerBusinessId: '',
          paymentQrImage: '',
          featuredImage: '',
          dataVerifiedAt: '',
          ...(shop.website ? {} : { website: '' }),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
  }

  console.log(JSON.stringify({ listedShops: shopDirectory.length, disabledSampleProviderAccounts: demoBusinessIds.length }));
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
