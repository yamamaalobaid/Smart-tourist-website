import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Business from '../models/Business.mongo';
import Place from '../models/Place.mongo';
import User from '../models/User.mongo';

dotenv.config();

interface DemoProduct {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  price: number;
  available: boolean;
  imageUrl: string;
  imageIsActual: false;
  imageType: 'photo';
  imageSourceUrl: string;
  imageAttribution: string;
  imageLicense: string;
  imageLicenseUrl: string;
  options?: {
    colors?: string[];
    sizes?: string[];
    customization?: boolean;
    engravingLabel?: string;
  };
}

interface DemoShop {
  slug: string;
  email: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  website?: string;
  deliveryLocations: string[];
  catalog: DemoProduct[];
}

const unsplashPhoto = (photoId: string, fileName: string) => ({
  imageUrl: `/images/products/${fileName}.jpg`,
  imageSourceUrl: `https://images.unsplash.com/photo-${photoId}`,
  imageAttribution: 'Unsplash',
  imageLicense: 'Unsplash License',
  imageLicenseUrl: 'https://unsplash.com/license',
});

const productPhotos = {
  silverRings: unsplashPhoto('1605100804763-247f67b3557e', 'modern-silver-ring'),
  artisticNecklace: unsplashPhoto('1506630448388-4e683c67ddb0', 'modern-pendant-display'),
  silverBracelets: unsplashPhoto('1573408301185-9146fe634ad0', 'modern-silver-bracelet'),
  silverEarrings: unsplashPhoto('1535632066927-ab7c9ab60908', 'modern-earrings'),
  goldRing: unsplashPhoto('1605100804763-247f67b3557e', 'modern-silver-ring'),
  goldNecklace: unsplashPhoto('1599643478518-a784e5dc4c8f', 'modern-pendant'),
  goldBracelet: unsplashPhoto('1602173574767-37ac01994b2a', 'modern-gold-bracelet'),
  pendantDisplay: unsplashPhoto('1506630448388-4e683c67ddb0', 'modern-pendant-display'),
  brassLantern: {
    imageUrl: '/images/products/mamluk-brass-lantern.jpg',
    imageSourceUrl: 'https://www.flickr.com/photos/43714545@N06/35601864193',
    imageAttribution: 'Prof. Mortel',
    imageLicense: 'CC BY 2.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
  ornamentalBox: {
    imageUrl: '/images/products/damascene-mosaic-box.jpg',
    imageSourceUrl: 'https://commons.wikimedia.org/wiki/File:Damascene_wooden_mosaic_box_with_central_star,_angled_view.jpg',
    imageAttribution: 'Mhd Joud',
    imageLicense: 'CC BY-SA 4.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  damascusStreet: {
    imageUrl: '/images/products/damascus-old-city-alley.jpg',
    imageSourceUrl: 'https://www.flickr.com/photos/69311043@N06/7480117250',
    imageAttribution: 'omarsyria',
    imageLicense: 'CC BY 2.0',
    imageLicenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
};

const silverOptions = {
  colors: ['فضي', 'فضي معتق'],
  customization: true,
  engravingLabel: 'النقش المطلوب',
};

const demoShops: DemoShop[] = [
  {
    slug: 'old-damascus-silverware',
    email: 'demo.shop.silver@example.com',
    nameAr: 'فضيات دمشق القديمة',
    nameEn: 'Old Damascus Silverware',
    descriptionAr: 'مشغولات فضية بتفاصيل مستوحاة من زخارف دمشق القديمة.',
    descriptionEn: 'Silver pieces with details inspired by Old Damascus patterns.',
    addressAr: 'العمارّة الجوانية، دمشق القديمة',
    addressEn: 'Al-Amara Al-Jouaniya, Old Damascus',
    phone: '+963 11 5450465',
    deliveryLocations: ['استلام من المتجر - العمارّة الجوانية', 'ساحة الأمويين - دمشق', 'باب توما - دمشق'],
    catalog: [
      {
        id: 'old-silver-ring',
        nameAr: 'خاتم فضي بنقش دمشقي',
        nameEn: 'Damascene Engraved Silver Ring',
        descriptionAr: 'خاتم فضي بزخرفة هندسية مع اختيار نقش قصير.',
        descriptionEn: 'Silver ring with geometric detailing and optional short engraving.',
        price: 325000,
        available: true,
        ...productPhotos.silverRings,
        imageIsActual: false,
        imageType: 'photo',
        options: { ...silverOptions, sizes: ['16', '18', '20', '22'] },
      },
      {
        id: 'old-silver-pendant',
        nameAr: 'قلادة فضية بوردة دمشقية',
        nameEn: 'Damascus Rose Silver Pendant',
        descriptionAr: 'قلادة فضية بتصميم وردة مستوحى من الحرف الدمشقي.',
        descriptionEn: 'Silver pendant with a rose motif inspired by Damascene craft.',
        price: 460000,
        available: true,
        ...productPhotos.artisticNecklace,
        imageIsActual: false,
        imageType: 'photo',
        options: silverOptions,
      },
      {
        id: 'old-silver-bracelet',
        nameAr: 'سوار فضي محفور',
        nameEn: 'Engraved Silver Cuff',
        descriptionAr: 'سوار مفتوح بنقش زخرفي وإمكانية إضافة الأحرف الأولى.',
        descriptionEn: 'Open cuff with ornamental detail and optional initials.',
        price: 390000,
        available: true,
        ...productPhotos.silverBracelets,
        imageIsActual: false,
        imageType: 'photo',
        options: silverOptions,
      },
    ],
  },
  {
    slug: 'samer-kozah',
    email: 'demo.shop.kozah@example.com',
    nameAr: 'مجوهرات سامر أنطون كزح',
    nameEn: 'Samer Antoun Kozah',
    descriptionAr: 'قطع فضية فنية بتصاميم معاصرة ولمسات من التراث الدمشقي.',
    descriptionEn: 'Artistic silver pieces combining contemporary design and Damascene heritage.',
    addressAr: 'باب توما، طلعة الفضة، دمشق',
    addressEn: 'Bab Touma, Talea Al-Fadda Avenue, Damascus',
    phone: '+963 944 441644',
    website: 'https://kozah.com/',
    deliveryLocations: ['استلام من المتجر - باب توما', 'ساحة الأمويين - دمشق', 'الحميدية - دمشق'],
    catalog: [
      {
        id: 'kozah-silver-necklace',
        nameAr: 'قلادة فضية بخطوط انسيابية',
        nameEn: 'Flowing Lines Silver Necklace',
        descriptionAr: 'قلادة فضية بتصميم فني بسيط.',
        descriptionEn: 'Silver necklace with a minimal artistic design.',
        price: 575000,
        available: true,
        ...productPhotos.artisticNecklace,
        imageIsActual: false,
        imageType: 'photo',
        options: silverOptions,
      },
      {
        id: 'kozah-silver-earrings',
        nameAr: 'أقراط فضية هندسية',
        nameEn: 'Geometric Silver Earrings',
        descriptionAr: 'زوج أقراط فضية بأشكال هندسية متداخلة.',
        descriptionEn: 'A pair of silver earrings with interlocking geometric forms.',
        price: 420000,
        available: true,
        ...productPhotos.silverEarrings,
        imageIsActual: false,
        imageType: 'photo',
        options: silverOptions,
      },
      {
        id: 'kozah-calligraphy-pendant',
        nameAr: 'تعليقة فضية قابلة للنقش',
        nameEn: 'Engravable Silver Pendant',
        descriptionAr: 'تعليقة فضية صغيرة مع خيار نقش اسم أو حرف.',
        descriptionEn: 'Small silver pendant with optional name or initial engraving.',
        price: 360000,
        available: true,
        ...productPhotos.pendantDisplay,
        imageIsActual: false,
        imageType: 'photo',
        options: silverOptions,
      },
    ],
  },
  {
    slug: 'stephan-jewelry',
    email: 'demo.shop.stephan@example.com',
    nameAr: 'مجوهرات ستيفان',
    nameEn: 'Stephan Jewelry',
    descriptionAr: 'تصاميم مجوهرات ذهبية يدوية ضمن كتالوج المشروع.',
    descriptionEn: 'Handcrafted gold jewelry designs in the project catalog.',
    addressAr: 'الحريقة، دمشق القديمة',
    addressEn: 'Al-Harika, Old Damascus',
    phone: '+963 11 2214294',
    deliveryLocations: ['استلام من المتجر - الحريقة', 'ساحة المرجة - دمشق', 'ساحة الأمويين - دمشق'],
    catalog: [
      {
        id: 'stephan-gold-ring',
        nameAr: 'خاتم ذهبي بنقش ناعم',
        nameEn: 'Fine Engraved Gold Ring',
        descriptionAr: 'خاتم بتصميم كلاسيكي ونقش زخرفي بسيط.',
        descriptionEn: 'Classic ring design with subtle ornamental engraving.',
        price: 4850000,
        available: true,
        ...productPhotos.goldRing,
        imageIsActual: false,
        imageType: 'photo',
        options: { sizes: ['16', '18', '20', '22'] },
      },
      {
        id: 'stephan-gold-pendant',
        nameAr: 'قلادة ذهبية بوردة',
        nameEn: 'Gold Rose Pendant',
        descriptionAr: 'قلادة ذهبية بتصميم وردة وحلية صغيرة.',
        descriptionEn: 'Gold necklace with a rose motif and small pendant.',
        price: 6250000,
        available: true,
        ...productPhotos.goldNecklace,
        imageIsActual: false,
        imageType: 'photo',
      },
      {
        id: 'stephan-gold-bracelet',
        nameAr: 'سوار ذهبي مزخرف',
        nameEn: 'Ornamental Gold Bracelet',
        descriptionAr: 'سوار ذهبي بتفاصيل زخرفية متكررة.',
        descriptionEn: 'Gold bracelet with repeating ornamental details.',
        price: 5400000,
        available: true,
        ...productPhotos.goldBracelet,
        imageIsActual: false,
        imageType: 'photo',
      },
    ],
  },
  {
    slug: 'george-joseph-obeid',
    email: 'demo.shop.obeid@example.com',
    nameAr: 'جورج وجوزيف عبيد',
    nameEn: 'George & Joseph Obeid',
    descriptionAr: 'مشغولات نحاسية وفسيفساء ومطبوعات فنية للمدينة القديمة.',
    descriptionEn: 'Brassware, mosaic craft, and Old City art prints.',
    addressAr: 'سوق الصاغة القديم، بجوار الجامع الأموي، دمشق',
    addressEn: 'The Old Jewellery Market, beside the Umayyad Mosque, Damascus',
    phone: '+963 11 2223145',
    deliveryLocations: ['استلام من المتجر - سوق الصاغة القديم', 'الحميدية - دمشق', 'ساحة الأمويين - دمشق'],
    catalog: [
      {
        id: 'obeid-mosaic-box',
        nameAr: 'علبة فسيفساء يدوية',
        nameEn: 'Handcrafted Mosaic Box',
        descriptionAr: 'علبة ديكور بنقوش هندسية مستوحاة من فسيفساء دمشق.',
        descriptionEn: 'Decorative box with geometric patterns inspired by Damascene mosaics.',
        price: 675000,
        available: true,
        ...productPhotos.ornamentalBox,
        imageIsActual: false,
        imageType: 'photo',
        options: { colors: ['أزرق', 'أخضر', 'أحمر'] },
      },
      {
        id: 'obeid-brass-lantern',
        nameAr: 'فانوس نحاسي مزخرف',
        nameEn: 'Ornamental Brass Lantern',
        descriptionAr: 'فانوس زخرفي بنقوش مستوحاة من أسواق المدينة القديمة.',
        descriptionEn: 'Decorative lantern with patterns inspired by the Old City souks.',
        price: 850000,
        available: true,
        ...productPhotos.brassLantern,
        imageIsActual: false,
        imageType: 'photo',
      },
      {
        id: 'obeid-old-city-print',
        nameAr: 'طبعة فنية للمدينة القديمة',
        nameEn: 'Old City Art Print',
        descriptionAr: 'طبعة فنية تصور قوساً وبيوتاً من الطراز الدمشقي.',
        descriptionEn: 'Art print depicting an arch and traditional Damascene houses.',
        price: 240000,
        available: true,
        ...productPhotos.damascusStreet,
        imageIsActual: false,
        imageType: 'photo',
        options: { sizes: ['20×30 سم', '30×40 سم'] },
      },
    ],
  },
];

const providerPassword = process.env.DEMO_SHOP_PROVIDER_PASSWORD || 'DemoShop!2026';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo shopping providers cannot be seeded in production.');
  }
  if (process.env.ALLOW_DEMO_SHOPPING_SEEDING !== 'true') {
    throw new Error('Set ALLOW_DEMO_SHOPPING_SEEDING=true to seed local project shopping data.');
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/damascus_tour_guide';
  const mongoHost = new URL(mongoUri).hostname.replace(/^\[|\]$/g, '');
  if (!['localhost', '127.0.0.1', '::1'].includes(mongoHost)) {
    throw new Error('Demo shopping data can only be seeded into a local MongoDB instance.');
  }
  await mongoose.connect(mongoUri);
  const credentials: Array<{ email: string; shop: string }> = [];

  for (const shop of demoShops) {
    const place = await Place.findOne({ nameEn: shop.nameEn });
    if (!place) {
      throw new Error(`Missing directory entry "${shop.nameEn}". Run sync-shop-directory first.`);
    }

    let user = await User.findOne({ email: shop.email });
    if (!user) {
      user = await User.create({
        email: shop.email,
        password: providerPassword,
        firstName: 'متجر',
        lastName: shop.slug,
        role: 'business_owner',
        language: 'ar',
        isVerified: true,
        isActive: true,
        isDemoAccount: true,
      });
    } else {
      user.password = providerPassword;
      user.role = 'business_owner';
      user.isVerified = true;
      user.isActive = true;
      user.isDemoAccount = true;
      await user.save();
    }

    const deliveryLocations = shop.deliveryLocations;
    const serviceDetails = {
      ...(place.serviceDetails || {}),
      primary: shop.descriptionAr,
      deliveryLocations,
      catalog: shop.catalog,
    };
    const business = await Business.findOneAndUpdate(
      { ownerId: user._id },
      {
        $set: {
          nameAr: shop.nameAr,
          nameEn: shop.nameEn,
          descriptionAr: shop.descriptionAr,
          descriptionEn: shop.descriptionEn,
          category: 'shop',
          addressAr: shop.addressAr,
          addressEn: shop.addressEn,
          phone: shop.phone,
          email: shop.email,
          website: shop.website,
          serviceDetails,
          status: 'approved',
          isVerified: true,
          placeId: place._id,
        },
        $unset: { paymentQrImage: '' },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );

    place.descriptionAr = shop.descriptionAr;
    place.descriptionEn = shop.descriptionEn;
    place.category = 'shop';
    place.contactPhone = shop.phone;
    place.website = shop.website || place.website;
    place.providerBusinessId = business._id;
    place.isProviderBusiness = true;
    place.isActive = true;
    place.bookingEnabled = true;
    place.isDemoData = true;
    place.serviceDetails = serviceDetails;
    place.paymentQrImage = undefined;
    await place.save();

    business.placeId = place._id;
    await business.save();
    credentials.push({ email: shop.email, shop: shop.nameAr });
  }

  const customerEmail = 'demo.customer@example.com';
  let customer = await User.findOne({ email: customerEmail });
  if (!customer) {
    customer = await User.create({
      email: customerEmail,
      password: providerPassword,
      firstName: 'عميل',
      lastName: 'المشروع',
      role: 'user',
      language: 'ar',
      isVerified: true,
      isActive: true,
      isDemoAccount: true,
    });
  } else {
    customer.password = providerPassword;
    customer.firstName = 'عميل';
    customer.lastName = 'المشروع';
    customer.role = 'user';
    customer.isVerified = true;
    customer.isActive = true;
    customer.isDemoAccount = true;
    await customer.save();
  }

  console.log(JSON.stringify({
    seededShops: demoShops.length,
    seededProducts: demoShops.reduce((total, shop) => total + shop.catalog.length, 0),
    credentials,
    customerEmail,
    sharedPassword: providerPassword,
    environment: 'development',
  }, null, 2));
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
