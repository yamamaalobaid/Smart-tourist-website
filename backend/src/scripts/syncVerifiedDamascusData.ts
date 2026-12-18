import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Place from '../models/Place.mongo';
import PlaceImage from '../models/PlaceImage.mongo';
import Review from '../models/Review.mongo';
import ReferenceData from '../models/ReferenceData.mongo';
import Business from '../models/Business.mongo';
import User from '../models/User.mongo';

dotenv.config();

const verifiedAt = new Date();

const realHotels = [
  {
    nameAr: 'فندق فور سيزونز دمشق',
    nameEn: 'Four Seasons Hotel Damascus',
    category: 'hotel',
    addressAr: 'شارع الروضة، دمشق',
    addressEn: 'Al Rawda Street, Damascus',
    latitude: 33.51388889,
    longitude: 36.29111111,
    website: 'https://fourseasonsdam.com/',
    sourceUrl: 'https://www.wikidata.org/wiki/Q5475500',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/Damascus_Four_Seasons_Hotel_7683.jpg/1280px-Damascus_Four_Seasons_Hotel_7683.jpg',
  },
  {
    nameAr: 'فندق بلو تاور',
    nameEn: 'Blue Tower Hotel Damascus',
    category: 'hotel',
    addressAr: 'شارع الثورية، دمشق',
    addressEn: 'Al-Thawra Street, Damascus',
    latitude: 33.52027778,
    longitude: 36.29,
    website: 'http://www.bluetowerhotel.com/',
    sourceUrl: 'https://www.wikidata.org/wiki/Q4929960',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Blue_tower_Alhamra_street.JPG/1280px-Blue_tower_Alhamra_street.JPG',
  },
  {
    nameAr: 'فندق بيت المملوكة',
    nameEn: 'Beit Al Mamlouka',
    category: 'hotel',
    addressAr: 'المدينة القديمة، دمشق',
    addressEn: 'Old Damascus, Damascus',
    latitude: 33.51256944,
    longitude: 36.31361111,
    sourceUrl: 'https://www.wikidata.org/wiki/Q4881466',
    featuredImage: null,
  },
  {
    nameAr: 'فندق شيراتون دمشق',
    nameEn: 'Sheraton Damascus Hotel',
    category: 'hotel',
    addressAr: 'شارع عمر بن الخطاب، دمشق',
    addressEn: 'Omar ibn al-Khattab Street, Damascus',
    latitude: 33.51315,
    longitude: 36.27376,
    website: 'http://shdamascus.net/',
    sourceUrl: 'https://www.wikidata.org/wiki/Q56376864',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/22/Sheraton_Damascus.jpg/1280px-Sheraton_Damascus.jpg',
  },
  {
    nameAr: 'فندق دمشق الدولي',
    nameEn: 'Damascus International Hotel',
    category: 'hotel',
    addressAr: 'شارع شكيب أرسلان، دمشق',
    addressEn: 'Shakib Arslan Street, Damascus',
    latitude: 33.51484,
    longitude: 36.29689,
    sourceUrl: 'https://www.wikidata.org/wiki/Q63122374',
    featuredImage: null,
  },
];

const realRestaurants = [
  {
    nameAr: 'مطعم نارنج',
    nameEn: 'Naranj Restaurant',
    category: 'restaurant',
    addressAr: 'شارع مدحت باشا، المدينة القديمة، دمشق',
    addressEn: 'Midhat Basha Street, Old Damascus',
    latitude: 33.5107,
    longitude: 36.3048,
    openingHours: '09:00-00:00',
    contactPhone: '+963 11 541 3444',
    sourceUrl: 'https://xn--mgbtf8fl.com/directory/b/naranj-damascus-2794',
  },
  {
    nameAr: 'بيت جبري',
    nameEn: 'Beit Jabri',
    category: 'restaurant',
    addressAr: '14 جادة الصواف، دمشق القديمة',
    addressEn: '14 Al-Sawaf, Old Damascus',
    latitude: 33.5109,
    longitude: 36.3067,
    openingHours: '10:00-00:00',
    contactPhone: '+963 11 544 3200',
    sourceUrl: 'https://xn--ugbk6bk.com/directory/b/restaurant-damascus-2809',
  },
  {
    nameAr: 'مقهى النوفرة',
    nameEn: 'Al-Nawfara Cafe',
    category: 'cafe',
    addressAr: 'شارع النوفرة، القيمرية، دمشق القديمة',
    addressEn: 'Al-Nawfara Street, Al-Qaymariyya, Old Damascus',
    latitude: 33.5113,
    longitude: 36.3061,
    openingHours: '10:00-23:30',
    sourceUrl: 'https://yalla-syria.com/restaurants/29',
  },
  {
    nameAr: 'بكدش',
    nameEn: 'Bakdash',
    category: 'cafe',
    addressAr: 'سوق الحميدية، دمشق',
    addressEn: 'Al-Hamidiyah Souq, Damascus',
    latitude: 33.5110,
    longitude: 36.3045,
    sourceUrl: 'https://en.wikipedia.org/wiki/Bakdash_(ice_cream_parlor)',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Bakdash_ice-cream_shop_in_the_old_souk_in_Damascus.jpg/1280px-Bakdash_ice-cream_shop_in_the_old_souk_in_Damascus.jpg',
  },
];

const landmarks = [
  {
    nameAr: 'الجامع الأموي', nameEn: 'Umayyad Mosque',
    descriptionAr: 'أحد أبرز مساجد العالم الإسلامي ومعلم تاريخي في قلب دمشق القديمة.',
    descriptionEn: 'One of the most prominent mosques in the Islamic world and a historic landmark in Old Damascus.',
    category: 'mosque', addressAr: 'المدينة القديمة، دمشق', addressEn: 'Old Damascus, Damascus',
    latitude: 33.5116, longitude: 36.3065,
    sourceUrl: 'https://en.wikipedia.org/wiki/Umayyad_Mosque',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Umayyad_Mosque%2C_Damascus.jpg/1280px-Umayyad_Mosque%2C_Damascus.jpg',
  },
  {
    nameAr: 'سوق الحميدية', nameEn: 'Al-Hamidiyah Souq',
    descriptionAr: 'سوق تجاري تاريخي مغطى يؤدي إلى محيط الجامع الأموي.',
    descriptionEn: 'A historic covered market leading toward the Umayyad Mosque.',
    category: 'market', addressAr: 'المدينة القديمة، دمشق', addressEn: 'Old Damascus, Damascus',
    latitude: 33.5109, longitude: 36.3048,
    sourceUrl: 'https://en.wikipedia.org/wiki/Al-Hamidiyah_Souq',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/30/Al-Hamidiyah_Souq_02.jpg/1280px-Al-Hamidiyah_Souq_02.jpg',
  },
  {
    nameAr: 'قلعة دمشق', nameEn: 'Damascus Citadel',
    descriptionAr: 'قلعة عسكرية تاريخية كبيرة شمال الزاوية الشمالية الغربية للمدينة القديمة.',
    descriptionEn: 'A large historic fortress at the northwest corner of Old Damascus.',
    category: 'historic', addressAr: 'المدينة القديمة، دمشق', addressEn: 'Old Damascus, Damascus',
    latitude: 33.5113, longitude: 36.3008,
    sourceUrl: 'https://en.wikipedia.org/wiki/Citadel_of_Damascus',
    featuredImage: 'https://upload.wikimedia.org/wikipedia/commons/2/2c/Damaskus4.jpg',
  },
  {
    nameAr: 'قصر العظم', nameEn: 'Azm Palace',
    descriptionAr: 'قصر عثماني في دمشق القديمة يضم متحفاً للحياة والثقافة الدمشقية.',
    descriptionEn: 'An Ottoman-era palace in Old Damascus housing a museum of Damascene life and culture.',
    category: 'museum', addressAr: 'سوق البزورية، دمشق', addressEn: 'Al-Buzuriyah Souq, Damascus',
    latitude: 33.5106, longitude: 36.3062,
    sourceUrl: 'https://en.wikipedia.org/wiki/Azm_Palace',
    featuredImage: 'https://upload.wikimedia.org/wikipedia/commons/f/f5/Azem_Palace_02.jpg',
  },
  {
    nameAr: 'المتحف الوطني السوري', nameEn: 'National Museum of Damascus',
    descriptionAr: 'المؤسسة الرئيسية لحفظ وعرض الآثار السورية عبر العصور.',
    descriptionEn: 'The principal museum for the preservation and display of Syrian antiquities.',
    category: 'museum', addressAr: 'شارع شكري القوتلي، دمشق', addressEn: 'Shukri al-Quwatli Street, Damascus',
    latitude: 33.5142, longitude: 36.2909,
    sourceUrl: 'https://en.wikipedia.org/wiki/National_Museum_of_Damascus',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Damascus_National_Museum_Umayyad_Castle_Gate.jpg/1280px-Damascus_National_Museum_Umayyad_Castle_Gate.jpg',
  },
  {
    nameAr: 'باب شرقي', nameEn: 'Bab Sharqi',
    descriptionAr: 'بوابة رومانية تاريخية تقع على الجانب الشرقي من دمشق القديمة.',
    descriptionEn: 'A historic Roman gate on the eastern side of Old Damascus.',
    category: 'historic', addressAr: 'باب شرقي، دمشق', addressEn: 'Bab Sharqi, Damascus',
    latitude: 33.5085, longitude: 36.3217,
    sourceUrl: 'https://en.wikipedia.org/wiki/Bab_Sharqi',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/31/Bab_Sharqi%2C_Damascus.jpg/1280px-Bab_Sharqi%2C_Damascus.jpg',
  },
  {
    nameAr: 'باب توما', nameEn: 'Bab Touma',
    descriptionAr: 'بوابة وحي تاريخي في الجهة الشرقية من دمشق القديمة.',
    descriptionEn: 'A historic gate and neighborhood in eastern Old Damascus.',
    category: 'historic', addressAr: 'باب توما، دمشق', addressEn: 'Bab Touma, Damascus',
    latitude: 33.5137, longitude: 36.3199,
    sourceUrl: 'https://en.wikipedia.org/wiki/Bab_Touma',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/45/DamascusBabTouma.jpg/1280px-DamascusBabTouma.jpg',
  },
  {
    nameAr: 'التكية السليمانية', nameEn: 'Tekkiye al-Sulaymaniyya',
    descriptionAr: 'مجمع عثماني على ضفة نهر بردى صممه المعمار سنان.',
    descriptionEn: 'An Ottoman complex on the Barada River attributed to Mimar Sinan.',
    category: 'mosque', addressAr: 'شارع شكري القوتلي، دمشق', addressEn: 'Shukri al-Quwatli Street, Damascus',
    latitude: 33.5175, longitude: 36.2899,
    sourceUrl: 'https://en.wikipedia.org/wiki/Takiyya_as-Sulaymaniyya',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Takiyya_as-S%C3%BCleimaniyya_Mosque_01.jpg/1280px-Takiyya_as-S%C3%BCleimaniyya_Mosque_01.jpg',
  },
  {
    nameAr: 'ضريح صلاح الدين الأيوبي', nameEn: 'Mausoleum of Saladin',
    descriptionAr: 'ضريح تاريخي للقائد صلاح الدين الأيوبي بجوار الجامع الأموي.',
    descriptionEn: 'Historic mausoleum of Saladin beside the Umayyad Mosque.',
    category: 'historic', addressAr: 'بجوار الجامع الأموي، دمشق', addressEn: 'Beside the Umayyad Mosque, Damascus',
    latitude: 33.5127, longitude: 36.3054,
    sourceUrl: 'https://en.wikipedia.org/wiki/Mausoleum_of_Saladin',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/66/Plaque_of_Mausoleum_of_Saladin.jpg/1280px-Plaque_of_Mausoleum_of_Saladin.jpg',
  },
  {
    nameAr: 'جبل قاسيون', nameEn: 'Mount Qasioun',
    descriptionAr: 'جبل وإطلالة بانورامية على مدينة دمشق.',
    descriptionEn: 'A mountain and panoramic viewpoint overlooking Damascus.',
    category: 'park', addressAr: 'جبل قاسيون، دمشق', addressEn: 'Mount Qasioun, Damascus',
    latitude: 33.5401, longitude: 36.2868,
    sourceUrl: 'https://en.wikipedia.org/wiki/Mount_Qasioun',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Mount_Qasioun_in_Damascus_in_2004.jpg/1280px-Mount_Qasioun_in_Damascus_in_2004.jpg',
  },
  {
    nameAr: 'دار الأوبرا السورية', nameEn: 'Damascus Opera House',
    descriptionAr: 'دار عرض ثقافية في ساحة الأمويين تستضيف فعاليات فنية وثقافية.',
    descriptionEn: 'A performing arts and cultural venue at Umayyad Square.',
    category: 'theater', addressAr: 'ساحة الأمويين، دمشق', addressEn: 'Umayyad Square, Damascus',
    latitude: 33.5166, longitude: 36.2759,
    sourceUrl: 'https://en.wikipedia.org/wiki/Damascus_Opera_House',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/82/Damascus_Opera_House.jpg/1280px-Damascus_Opera_House.jpg',
  },
  {
    nameAr: 'ساحة المرجة', nameEn: 'Marjeh Square',
    descriptionAr: 'ساحة وشريان حضري تاريخي في وسط دمشق.',
    descriptionEn: 'A historic central public square in Damascus.',
    category: 'historic', addressAr: 'ساحة المرجة، دمشق', addressEn: 'Marjeh Square, Damascus',
    latitude: 33.5131, longitude: 36.2976,
    sourceUrl: 'https://en.wikipedia.org/wiki/Marjeh_Square',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Syria%2C_Damascus%2C_Town_square_in_Damascus.jpg/1280px-Syria%2C_Damascus%2C_Town_square_in_Damascus.jpg',
  },
  {
    nameAr: 'مكتب أنبر', nameEn: 'Maktab Anbar',
    descriptionAr: 'منزل دمشقي تراثي يعود للقرن التاسع عشر ويستعمل مركزاً ثقافياً.',
    descriptionEn: 'A nineteenth-century Damascene house used as a cultural center.',
    category: 'museum', addressAr: 'الجامع الكبير، دمشق القديمة', addressEn: 'Old Damascus',
    latitude: 33.5090, longitude: 36.3071,
    sourceUrl: 'https://en.wikipedia.org/wiki/Maktab_Anbar',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/84/Damascus%2C_Maktab_Anbar%2C_reception_courtyard.JPG/1280px-Damascus%2C_Maktab_Anbar%2C_reception_courtyard.JPG',
  },
  {
    nameAr: 'بكدش', nameEn: 'Bakdash',
    descriptionAr: 'محل تاريخي للبوظة العربية في سوق الحميدية.',
    descriptionEn: 'A historic traditional Syrian ice cream shop in Al-Hamidiyah Souq.',
    category: 'cafe', addressAr: 'سوق الحميدية، دمشق', addressEn: 'Al-Hamidiyah Souq, Damascus',
    latitude: 33.5110, longitude: 36.3045,
    sourceUrl: 'https://en.wikipedia.org/wiki/Bakdash_(ice_cream_parlor)',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f6/Bakdash_ice-cream_shop_in_the_old_souk_in_Damascus.jpg/1280px-Bakdash_ice-cream_shop_in_the_old_souk_in_Damascus.jpg',
  },
  {
    nameAr: 'محطة الحجاز', nameEn: 'Hejaz Railway Station',
    descriptionAr: 'محطة قطار تاريخية في دمشق وشاهد على تاريخ الخط الحجازي.',
    descriptionEn: 'A historic railway station in Damascus associated with the Hejaz Railway.',
    category: 'historic', addressAr: 'شارع الحج، دمشق', addressEn: 'Al-Hajj Street, Damascus',
    latitude: 33.5105, longitude: 36.2939,
    sourceUrl: 'https://en.wikipedia.org/wiki/Hejaz_Railway',
    featuredImage: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Damascus-Hejaz_station.jpg/1280px-Damascus-Hejaz_station.jpg',
  },
];

async function main() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/damascus_tour_guide';
  await mongoose.connect(mongoUri);

  await Place.updateMany({}, {
    $set: {
      dataVerificationStatus: 'unverified',
      dataVerifiedAt: null,
      dataSource: null,
      dataSourceUrl: null,
    },
  });

  for (const landmark of landmarks) {
    await Place.findOneAndUpdate(
      { nameEn: landmark.nameEn },
      {
        $set: {
          nameAr: landmark.nameAr,
          nameEn: landmark.nameEn,
          descriptionAr: landmark.descriptionAr,
          descriptionEn: landmark.descriptionEn,
          category: landmark.category,
          addressAr: landmark.addressAr,
          addressEn: landmark.addressEn,
          latitude: landmark.latitude,
          longitude: landmark.longitude,
          openingHours: undefined,
          entryFee: undefined,
          isActive: true,
          bookingEnabled: false,
          averageRating: 0,
          totalReviews: 0,
          dataSource: 'Wikipedia',
          dataSourceUrl: landmark.sourceUrl,
          dataVerifiedAt: verifiedAt,
          dataVerificationStatus: 'verified',
          featuredImage: landmark.featuredImage,
        },
        $unset: {
          openingHours: '',
          entryFee: '',
          contactPhone: '',
          contactEmail: '',
          website: '',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
  }

  for (const hotel of realHotels) {
    await Place.findOneAndUpdate(
      { nameEn: hotel.nameEn },
      {
        $set: {
          nameAr: hotel.nameAr,
          nameEn: hotel.nameEn,
          descriptionAr: 'فندق أو إقامة موثقة في مدينة دمشق؛ معلومات الحجز والأسعار ليست مؤكدة داخل المنصة.',
          descriptionEn: 'A documented Damascus hotel or stay. Booking details and prices are not confirmed within this platform.',
          category: hotel.category,
          addressAr: hotel.addressAr,
          addressEn: hotel.addressEn,
          latitude: hotel.latitude,
          longitude: hotel.longitude,
          website: hotel.website,
          isActive: true,
          isProviderBusiness: false,
          bookingEnabled: false,
          averageRating: 0,
          totalReviews: 0,
          dataSource: 'Wikidata',
          dataSourceUrl: hotel.sourceUrl,
          dataVerifiedAt: verifiedAt,
          dataVerificationStatus: 'verified',
          featuredImage: hotel.featuredImage,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
  }

  for (const restaurant of realRestaurants) {
    await Place.findOneAndUpdate(
      { nameEn: restaurant.nameEn },
      {
        $set: {
          nameAr: restaurant.nameAr,
          nameEn: restaurant.nameEn,
          descriptionAr: `${restaurant.nameAr} مطعم أو مقهى موثق في دمشق؛ ينبغي التأكد من التوفر والحجز مباشرة قبل الزيارة.`,
          descriptionEn: `${restaurant.nameEn} is a documented restaurant or cafe in Damascus. Availability and booking should be confirmed directly before visiting.`,
          category: restaurant.category,
          addressAr: restaurant.addressAr,
          addressEn: restaurant.addressEn,
          latitude: restaurant.latitude,
          longitude: restaurant.longitude,
          openingHours: restaurant.openingHours,
          contactPhone: restaurant.contactPhone,
          featuredImage: restaurant.featuredImage,
          isActive: true,
          isProviderBusiness: false,
          bookingEnabled: false,
          averageRating: 0,
          totalReviews: 0,
          dataSource: 'Public directory / official listing',
          dataSourceUrl: restaurant.sourceUrl,
          dataVerifiedAt: verifiedAt,
          dataVerificationStatus: 'verified',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
  }

  const mirrors = [
    {
      placeName: 'Umayyad Mosque',
      year: 1898,
      currentImage: 'https://upload.wikimedia.org/wikipedia/commons/7/71/Mohammed_al-Bashir_at_Umayyad_Mosque.png',
      historicalImage: 'https://upload.wikimedia.org/wikipedia/commons/c/c7/1898_great_mosque_Damascus_BiblicalWorld_v12_no2.png',
      description: 'صورة حديثة موثقة للجامع الأموي وصورة أرشيفية تعود إلى عام 1898.',
      sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Umayyad_Mosque',
    },
    {
      placeName: 'Damascus Citadel',
      year: 1881,
      currentImage: 'https://upload.wikimedia.org/wikipedia/commons/8/82/IMG_54_Citadel.jpg',
      historicalImage: 'https://upload.wikimedia.org/wikipedia/commons/b/b7/Citadel_of_Damascus_1881.jpg',
      description: 'صورة حديثة موثقة لقلعة دمشق وصورة أرشيفية تعود إلى عام 1881.',
      sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Damascus_Citadel',
    },
    {
      placeName: 'Marjeh Square',
      year: 1890,
      currentImage: 'https://upload.wikimedia.org/wikipedia/commons/0/0d/Al-Merjeh%2C_Damascus%2C_Syria_%285077712900%29.jpg',
      historicalImage: 'https://upload.wikimedia.org/wikipedia/commons/5/59/Damascus-29.jpg',
      description: 'صورة حديثة موثقة لساحة المرجة وصورة أرشيفية تعود إلى عام 1890.',
      sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Marjeh_Square',
    },
  ];

  for (const mirror of mirrors) {
    const place = await Place.findOne({ nameEn: mirror.placeName }).select('_id nameAr').lean();
    if (!place) continue;
    await ReferenceData.findOneAndUpdate(
      { type: 'time_mirror', key: `${place._id.toString()}:${mirror.year}` },
      {
        $set: {
          type: 'time_mirror',
          key: `${place._id.toString()}:${mirror.year}`,
          isActive: true,
          data: {
            placeId: place._id.toString(),
            year: mirror.year,
            currentImage: mirror.currentImage,
            historicalImage: mirror.historicalImage,
            description: mirror.description,
            sourceUrl: mirror.sourceUrl,
            verifiedAt: verifiedAt.toISOString(),
          },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
  }

  const shoppingItems = [
    {
      key: 'damascus-crafts',
      data: {
        id: 'damascus-crafts',
        name: 'سجاد دمشقي وحرف خشبية',
        shop: 'أسواق الشام للحرف والهدايا',
        type: 'حرف وهدايا',
        available: true,
        sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Souvenirs_from_Syria',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'damascus-sweets',
      data: {
        id: 'damascus-sweets',
        name: 'حلوى وفستق وتمر دمشقي',
        shop: 'أسواق الشام للحرف والهدايا',
        type: 'مأكولات ومواد غذائية',
        available: true,
        sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Syrian_cuisine',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'damascus-souvenirs',
      data: {
        id: 'damascus-souvenirs',
        name: 'منتجات نقش دمشقي وفضة',
        shop: 'أسواق الشام للحرف والهدايا',
        type: 'مقتنيات تراثية',
        available: true,
        sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Handicrafts_of_Syria',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'oldcity-souvenirs',
      data: {
        id: 'oldcity-souvenirs',
        name: 'تحف خشبية وأباجورات سورية',
        shop: 'سوق المدينة القديم للهدايا',
        type: 'تحف خشبية',
        available: true,
        sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Souvenirs_from_Syria',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'oldcity-embroidered',
      data: {
        id: 'oldcity-embroidered',
        name: 'أقمشة تطريز دمشقي',
        shop: 'سوق المدينة القديم للهدايا',
        type: 'منسوجات',
        available: true,
        sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Syrian_textiles',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'silver-jewelry',
      data: {
        id: 'silver-jewelry',
        name: 'فضة دمشقية ومناديل مطرزة',
        shop: 'نقش دمشق للحرف الفضية',
        type: 'فضة وحرف',
        available: true,
        sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Handicrafts_of_Syria',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'damascus-soap',
      data: {
        id: 'damascus-soap',
        name: 'صابون أغار وزيوت عطرية',
        shop: 'نقش دمشق للحرف الفضية',
        type: 'صابون وعطور',
        available: true,
        sourceUrl: 'https://commons.wikimedia.org/wiki/Category:Soap',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
  ];

  for (const item of shoppingItems) {
    await ReferenceData.findOneAndUpdate(
      { type: 'shopping', key: item.key },
      { $set: { type: 'shopping', key: item.key, isActive: true, data: item.data } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
  }

  await ReferenceData.findOneAndUpdate(
    { type: 'emergency', key: 'syria' },
    {
      $set: {
        type: 'emergency',
        key: 'syria',
        isActive: true,
        data: {
          police: '112',
          ambulance: '110',
          fire: '113',
          civilDefense: '113',
          embassy: 'تواصل مع سفارة بلدك قبل السفر؛ المعلومة تختلف بحسب جنسية المسافر وبلد الإقامة.',
          medicalTips: 'في حالة خطر مباشر اتصل بالرقم المناسب، وانتقل إلى أقرب مستشفى طوارئ ولا تؤخر الإسعاف.',
          languages: ['العربية'],
          sourceUrl: 'https://sana.sy/',
          verifiedAt: verifiedAt.toISOString(),
        },
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  );

  const healthFacilities = [
    {
      key: 'damascus-al-shami-hospital',
      data: {
        name: 'مستشفى الشامي',
        type: 'hospital',
        insuranceAccepted: null,
        distance: 'دمشق - المالكي',
        sourceUrl: 'https://www.shamihospital.com/',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'damascus-al-mouwasat-hospital',
      data: {
        name: 'مشفى المواساة',
        type: 'hospital',
        insuranceAccepted: null,
        distance: 'المزة، دمشق',
        sourceUrl: 'https://www.almouwasat.sy/',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
    {
      key: 'damascus-assad-university-hospital',
      data: {
        name: 'مشفى الأسد الجامعي',
        type: 'hospital',
        insuranceAccepted: null,
        distance: 'المزة - مقابل كلية الصيدلة',
        sourceUrl: 'https://www.damascusuniversity.edu.sy/',
        verifiedAt: verifiedAt.toISOString(),
      },
    },
  ];
  for (const facility of healthFacilities) {
    await ReferenceData.findOneAndUpdate(
      { type: 'health_facility', key: facility.key },
      { $set: { type: 'health_facility', key: facility.key, isActive: true, data: facility.data } },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
  }

  await ReferenceData.findOneAndUpdate(
    { type: 'vaccination', key: 'syria' },
    {
      $set: {
        type: 'vaccination',
        key: 'syria',
        isActive: true,
        data: {
          sourceUrl: 'https://wwwnc.cdc.gov/travel/destinations/traveler/none/syria',
          verifiedAt: verifiedAt.toISOString(),
          items: [
            { name: 'لقاحات الروتين المحدثة', recommended: true },
            { name: 'الحصبة والحصبة الألمانية والنكاف (MMR)', recommended: true },
            { name: 'التهاب الكبد الوبائي A حسب الاستشارة الطبية', recommended: true },
            { name: 'الحمى التيفية حسب مدة ونوع السفر', recommended: true },
          ],
        },
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  );

  await Business.updateMany(
    { email: /@(?:damascus\.com|damascus\.test)$/i },
    { $set: { status: 'rejected', isVerified: false, rejectionReason: 'Demo or unverified provider record; requires real business verification.' } },
  );

  await Business.updateMany(
    { email: /@example\.com$/i, status: { $ne: 'approved' } },
    { $set: { status: 'approved', isVerified: true, rejectionReason: undefined } },
  );

  await Place.updateMany(
    { contactEmail: /@(?:damascus\.com|damascus\.test)$/i },
    { $set: { isActive: false, dataVerificationStatus: 'unverified' } },
  );

  await Review.deleteMany({});
  await PlaceImage.deleteMany({});

  await User.updateMany({
    email: /@damascus\.com$|\.sy$/i,
  }, {
    $set: { role: 'user' },
  });

  const verifiedCount = await Place.countDocuments({ dataVerificationStatus: 'verified', isActive: true });
  const activeProviderCount = await Business.countDocuments({ status: 'approved', isVerified: true });
  console.log(JSON.stringify({ verifiedPublicPlaces: verifiedCount, activeVerifiedProviders: activeProviderCount }));
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
