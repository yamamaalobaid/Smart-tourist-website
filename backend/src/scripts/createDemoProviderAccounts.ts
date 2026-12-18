import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.mongo';
import Business from '../models/Business.mongo';
import Place from '../models/Place.mongo';
import QRCode from 'qrcode';

dotenv.config();

const providers = [
  {
    email: 'hotel.daralsham@example.com',
    nameAr: 'دار الشام الفندقية',
    nameEn: 'Dar Al-Sham Hotel',
    category: 'hotel',
    phone: '+963 11 223 4455',
    addressAr: 'شارع عبد المنعم رياض، دمشق',
    addressEn: 'Abdulmunim Riad Street, Damascus',
    paymentApp: 'Sham Cash',
    demoAccount: '963112234455',
  },
  {
    email: 'restaurant.yasmin@example.com',
    nameAr: 'مطبخ الياسمين الدمشقي',
    nameEn: 'Jasmine Damascene Kitchen',
    category: 'restaurant',
    phone: '+963 11 333 7788',
    addressAr: 'باب توما، دمشق',
    addressEn: 'Bab Touma, Damascus',
    paymentApp: 'الهرم',
    demoAccount: '963113337788',
  },
  {
    email: 'taxi.sham@example.com',
    nameAr: 'الشام للخدمات والمواصلات',
    nameEn: 'Sham Transport Services',
    category: 'taxi',
    phone: '+963 988 221 144',
    addressAr: 'ساحة الأمويين، دمشق',
    addressEn: 'Umayyad Square, Damascus',
    paymentApp: 'الفؤاد',
    demoAccount: '963988221144',
  },
  {
    email: 'guide.damascus@example.com',
    nameAr: 'رؤى دمشق للسياحة',
    nameEn: 'Damascus Views Tourism',
    category: 'tour_guide',
    phone: '+963 944 661 209',
    addressAr: 'المدينة القديمة، دمشق',
    addressEn: 'Old Damascus, Damascus',
    paymentApp: 'القدموس',
    demoAccount: '963944661209',
  },
  {
    email: 'transport.barada@example.com',
    nameAr: 'بردى للنقل السياحي',
    nameEn: 'Barada Tourist Transport',
    category: 'tourist_transport',
    phone: '+963 933 440 712',
    addressAr: 'شارع بغداد، دمشق',
    addressEn: 'Baghdad Street, Damascus',
    paymentApp: 'Sham Cash',
    demoAccount: '963933440712',
  },
  {
    email: 'luggage.damascus@example.com',
    nameAr: 'شحن دمشق للأمتعة',
    nameEn: 'Damascus Luggage Transfer',
    category: 'luggage_delivery',
    phone: '+963 955 771 330',
    addressAr: 'فندق السبع نجوم، دمشق',
    addressEn: 'Seven Stars Hotel Area, Damascus',
    paymentApp: 'الهرم',
    demoAccount: '963955771330',
  },
  {
    email: 'cars.sham@example.com',
    nameAr: 'سيارات الشام للتأجير',
    nameEn: 'Sham Car Rental',
    category: 'car_rental',
    phone: '+963 966 112 440',
    addressAr: 'طريق المطار، دمشق',
    addressEn: 'Airport Road, Damascus',
    paymentApp: 'الفؤاد',
    demoAccount: '963966112440',
  },
  {
    email: 'market.damascus@example.com',
    nameAr: 'متجر تجريبي للإكسسوارات الدمشقية',
    nameEn: 'Demo Damascene Accessories Shop',
    category: 'shop',
    phone: '+963 11 225 8877',
    addressAr: 'الشارع المستقيم، باب توما، دمشق',
    addressEn: 'Straight Street, Bab Touma, Damascus',
    paymentApp: 'القدموس',
    demoAccount: '963112258877',
  },
  {
    email: 'oldcity.market@example.com',
    nameAr: 'متجر تجريبي للهدايا والتحف',
    nameEn: 'Demo Gifts and Souvenirs Shop',
    category: 'shop',
    phone: '+963 11 226 9911',
    addressAr: 'سوق المرادية، نهاية سوق الحميدية، دمشق القديمة',
    addressEn: 'Souq Al-Muradiyya, end of Al-Hamidiyah Souq, Old Damascus',
    paymentApp: 'Sham Cash',
    demoAccount: '963112269911',
  },
  {
    email: 'handcraft.damascus@example.com',
    nameAr: 'متجر تجريبي للمجوهرات الفضية والنقش',
    nameEn: 'Demo Silver Jewelry and Engraving Shop',
    category: 'shop',
    phone: '+963 11 227 3311',
    addressAr: 'باب توما، شارع التلة الفضية، دمشق',
    addressEn: 'Bab Touma, Talea Al-Fadda Avenue, Damascus',
    paymentApp: 'الفؤاد',
    demoAccount: '963112273311',
  },
];

const shopCatalog = (email: string) => {
  if (email === 'market.damascus@example.com') {
    return [
      {
        id: 'damascus-accessory-set',
        nameAr: 'طقم إكسسوارات دمشقي',
        nameEn: 'Damascus accessory set',
        descriptionAr: 'أسورة وأقراط بتصميم دمشقي مستوحى من الأرابسك.',
        descriptionEn: 'Bracelet and earrings with Damascene arabesque motifs.',
        price: 85000,
        available: true,
        options: { colors: ['ذهبي', 'فضي', 'نحاسي'], customization: false },
      },
      {
        id: 'damascus-bracelet',
        nameAr: 'سوار دمشقي مطلي',
        nameEn: 'Damascene plated bracelet',
        descriptionAr: 'سوار يومي بخامة خفيفة وتفاصيل تراثية.',
        descriptionEn: 'Lightweight everyday bracelet with traditional details.',
        price: 42000,
        available: true,
        options: { colors: ['ذهبي', 'فضي'], customization: false },
      },
    ];
  }
  if (email === 'oldcity.market@example.com') {
    return [
      {
        id: 'damascus-gift-box',
        nameAr: 'صندوق هدايا دمشقي',
        nameEn: 'Damascus gift box',
        descriptionAr: 'صندوق يجمع مقتنيات صغيرة وصابوناً ومذكرة بإلهام دمشقي.',
        descriptionEn: 'A gift box with small Damascene souvenirs, soap, and a notebook.',
        price: 65000,
        available: true,
        options: { colors: ['كحلي', 'ذهبي', 'أخضر'], customization: true, engravingLabel: 'الاسم أو عبارة الهدايا' },
      },
      {
        id: 'damascus-souvenir-plaque',
        nameAr: 'لوحة تذكارية للجامع الأموي',
        nameEn: 'Umayyad Mosque souvenir plaque',
        descriptionAr: 'لوحة صغيرة من حرم الجامع الأموي بعبارة قابلة للطباعة.',
        descriptionEn: 'Small souvenir plaque inspired by the Umayyad Mosque.',
        price: 38000,
        available: true,
        options: { colors: ['كحلي', 'أبيض', 'بني'], customization: true, engravingLabel: 'العبارة المراد كتابتها' },
      },
    ];
  }
  return [
    {
      id: 'silver-damascus-pendant',
      nameAr: 'قلادة فضية بنقش دمشقي',
      nameEn: 'Silver pendant with Damascene engraving',
      descriptionAr: 'قلادة فضية بلون فضي أو ذهبي مع إمكانية نقش اسم أو عبارة قصيرة.',
      descriptionEn: 'Silver pendant with silver or gold finish and short engraving option.',
      price: 95000,
      available: true,
      options: { colors: ['فضي', 'ذهبي'], customization: true, engravingLabel: 'الاسم المراد نحته على الفضة' },
    },
    {
      id: 'silver-damascus-ring',
      nameAr: 'خاتم فضة نقشة دمشقي',
      nameEn: 'Silver Damascene ring',
      descriptionAr: 'خاتم فضة بتصميم عربي ومقاسات قابلة للتأكيد مع المزود.',
      descriptionEn: 'Arabesque silver ring with size confirmed by the provider.',
      price: 78000,
      available: true,
      options: { colors: ['فضي', 'ذهبي'], sizes: ['US 5', 'US 6', 'US 7', 'US 8', 'US 9'], customization: true, engravingLabel: 'النقش الداخلي للخاتم' },
    },
  ];
};

const password = 'DemoProvider!2026';
const getProviderDescription = (provider: typeof providers[number]) => {
  const shopDescriptions: Record<string, string> = {
    'market.damascus@example.com': 'كتالوج تجريبي لإكسسوارات مستوحاة من الحرف الدمشقية.',
    'oldcity.market@example.com': 'كتالوج تجريبي للهدايا والتحف التذكارية.',
    'handcraft.damascus@example.com': 'كتالوج تجريبي للمجوهرات الفضية وخيارات النقش.',
  };
  if (shopDescriptions[provider.email]) return shopDescriptions[provider.email];
  if (provider.category === 'hotel') return 'غرف فردية ومزدوجة، إفطار وواي فاي';
  if (provider.category === 'restaurant') return 'مطبخ دمشقي، مشاوي وحلويات ووجبات عائلية';
  if (provider.category === 'taxi') return 'تنقل داخل دمشق والمطارات والوجهات القريبة';
  if (provider.category === 'tour_guide') return 'جولات عربية وإنجليزية للمدينة القديمة والمعالم';
  return 'فانات وسيارات للمجموعات والرحلات السياحية';
};
const oldDemoEmails = [
  'demo.hotel@damascus.test',
  'demo.restaurant@damascus.test',
  'demo.taxi@damascus.test',
  'demo.guide@damascus.test',
  'demo.transport@damascus.test',
];

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo provider accounts cannot be created in production.');
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/damascus_tour_guide';
  await mongoose.connect(mongoUri);

  const oldUsers = await User.find({ email: { $in: oldDemoEmails } }).select('_id').lean();
  const oldUserIds = oldUsers.map((user) => user._id);
  if (oldUserIds.length) {
    const oldBusinesses = await Business.find({ ownerId: { $in: oldUserIds } }).select('_id placeId').lean();
    const oldPlaceIds = oldBusinesses.map((business) => business.placeId).filter(Boolean);
    if (oldPlaceIds.length) await Place.deleteMany({ _id: { $in: oldPlaceIds } });
    await Business.deleteMany({ ownerId: { $in: oldUserIds } });
    await User.deleteMany({ _id: { $in: oldUserIds } });
  }

  const created: string[] = [];
  for (const provider of providers) {
    const catalog = provider.category === 'shop' ? shopCatalog(provider.email) : [];
    const primaryDescription = getProviderDescription(provider);
    const paymentPayload = [
      'حساب دفع تجريبي',
      provider.paymentApp,
      provider.nameAr,
      `الحساب: ${provider.demoAccount}`,
      'لا يمثل حساباً بنكياً حقيقياً',
    ].join('\n');
    const paymentQrImage = await QRCode.toDataURL(paymentPayload, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 420,
      color: { dark: '#111827', light: '#ffffff' },
    });
    let user = await User.findOne({ email: provider.email });
    if (!user) {
      user = await User.create({
        email: provider.email,
        password,
        firstName: 'مزود',
        lastName: 'تجريبي',
        phone: undefined,
        role: 'business_owner',
        language: 'ar',
        isVerified: true,
      });
      created.push(provider.email);
    } else {
      user.role = 'business_owner';
      user.isVerified = true;
      await user.save();
    }

    const business = await Business.findOneAndUpdate(
      { ownerId: user._id },
      {
        $set: {
          nameAr: provider.nameAr,
          nameEn: provider.nameEn,
          descriptionAr: 'حساب مزود تجريبي ببيانات مخصصة لاختبار المنصة.',
          descriptionEn: 'Demo provider account with sample data for platform testing.',
          category: provider.category,
          addressAr: provider.addressAr,
          addressEn: provider.addressEn,
          phone: provider.phone,
          email: provider.email,
          serviceDetails: {
            primary: primaryDescription,
            price: provider.category === 'hotel'
              ? 'ابتداءً من 180,000 ل.س'
              : provider.category === 'restaurant'
                ? 'ابتداءً من 60,000 ل.س للشخص'
                : 'السعر النهائي يؤكده المزود',
            availability: 'متاح بالحجز المسبق',
            paymentApp: provider.paymentApp,
            paymentAccount: provider.demoAccount,
            paymentNote: 'بيانات تجريبية للاختبار فقط — المزود يحدد رمز الحوالة بعد التأكيد',
            catalog,
          },
          paymentQrImage,
          status: 'approved',
          isVerified: true,
          rejectionReason: undefined,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );

    let place = await Place.findOne({ providerBusinessId: business._id });
    if (!place) {
      place = await Place.create({
        nameAr: provider.nameAr,
        nameEn: provider.nameEn,
        descriptionAr: 'حساب مزود تجريبي لعرض تدفق الطلبات والدفع.',
        descriptionEn: 'Demo provider account for testing the request and payment flow.',
        category: provider.category,
        addressAr: provider.addressAr,
        addressEn: provider.addressEn,
        isProviderBusiness: true,
        providerBusinessId: business._id,
        isActive: true,
        bookingEnabled: true,
        dataVerificationStatus: 'unverified',
        averageRating: 0,
        totalReviews: 0,
        serviceDetails: {
          primary: primaryDescription,
          price: provider.category === 'hotel'
            ? 'ابتداءً من 180,000 ل.س'
            : provider.category === 'restaurant'
              ? 'ابتداءً من 60,000 ل.س للشخص'
              : 'السعر النهائي يؤكده المزود',
          availability: 'يومي بالحجز المسبق',
          paymentApp: provider.paymentApp,
          paymentAccount: provider.demoAccount,
          paymentNote: 'بيانات تجريبية للاختبار فقط',
          catalog,
        },
        paymentQrImage,
      });
    } else {
      place.nameAr = provider.nameAr;
      place.nameEn = provider.nameEn;
      place.descriptionAr = 'حساب مزود تجريبي لعرض تدفق الطلبات والدفع.';
      place.descriptionEn = 'Demo provider account for testing the request and payment flow.';
      place.category = provider.category;
      place.addressAr = provider.addressAr;
      place.addressEn = provider.addressEn;
      place.isProviderBusiness = true;
      place.providerBusinessId = business._id;
      place.isActive = true;
      place.bookingEnabled = true;
      place.dataVerificationStatus = 'unverified';
      place.serviceDetails = {
        primary: primaryDescription,
        price: provider.category === 'hotel'
          ? 'ابتداءً من 180,000 ل.س'
          : provider.category === 'restaurant'
            ? 'ابتداءً من 60,000 ل.س للشخص'
            : 'السعر النهائي يؤكده المزود',
        availability: 'يومي بالحجز المسبق',
        paymentApp: provider.paymentApp,
        paymentAccount: provider.demoAccount,
        paymentNote: 'بيانات تجريبية للاختبار فقط',
        catalog,
      };
      place.paymentQrImage = paymentQrImage;
      await place.save();
    }
    business.placeId = place._id;
    await business.save();
  }

  console.log(JSON.stringify({
    createdCount: created.length,
    totalProviders: providers.length,
    environment: 'development',
  }));
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
