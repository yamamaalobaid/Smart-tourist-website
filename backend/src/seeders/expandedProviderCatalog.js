"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expandedProviderPlaces = exports.expandedProviderBusinesses = exports.expandedProviderUsers = void 0;
exports.expandedProviderUsers = [
    { _id: '507f1f77bcf86cd799439049', email: 'provider.hotel.oldcity@damascus.com', password: 'password123', role: 'business_owner', firstName: 'جود', lastName: 'الدمشقي', phone: '+963977000049', language: 'ar', isVerified: true },
    { _id: '507f1f77bcf86cd799439050', email: 'provider.hotel.barada@damascus.com', password: 'password123', role: 'business_owner', firstName: 'وائل', lastName: 'الحموي', phone: '+963977000050', language: 'ar', isVerified: true },
    { _id: '507f1f77bcf86cd799439051', email: 'provider.restaurant.naranj@damascus.com', password: 'password123', role: 'business_owner', firstName: 'تالا', lastName: 'العلي', phone: '+963977000051', language: 'ar', isVerified: true },
    { _id: '507f1f77bcf86cd799439052', email: 'provider.restaurant.souq@damascus.com', password: 'password123', role: 'business_owner', firstName: 'باسل', lastName: 'الحلبي', phone: '+963977000052', language: 'ar', isVerified: true },
    { _id: '507f1f77bcf86cd799439053', email: 'provider.experience@damascus.com', password: 'password123', role: 'business_owner', firstName: 'رؤى', lastName: 'خليل', phone: '+963977000053', language: 'ar', isVerified: true },
];
exports.expandedProviderBusinesses = [
    {
        _id: '507f1f77bcf86cd799439069', ownerId: '507f1f77bcf86cd799439049', placeId: '507f1f77bcf86cd799439078',
        nameAr: 'بيت الشام التراثي', nameEn: 'Bayt Al-Sham Heritage Hotel',
        descriptionAr: 'إقامة تراثية هادئة في المدينة القديمة مع غرف دمشقية وفناء داخلي.',
        descriptionEn: 'A quiet heritage stay in the Old City with Damascene rooms and an inner courtyard.',
        category: 'hotel', addressAr: 'باب توما، دمشق', addressEn: 'Bab Touma, Damascus',
        phone: '+963112410101', email: 'stay@bayt-alsham.sy', website: 'https://bayt-alsham.sy',
        latitude: 33.5141, longitude: 36.3191, status: 'approved',
        serviceDetails: { roomTypes: 'غرفة تراثية، جناح عائلي', priceRange: '180000-420000 SYP', amenities: 'فطور دمشقي، واي فاي، فناء داخلي' },
    },
    {
        _id: '507f1f77bcf86cd799439070', ownerId: '507f1f77bcf86cd799439050', placeId: '507f1f77bcf86cd799439079',
        nameAr: 'فندق بردى بوتيك', nameEn: 'Barada Boutique Hotel',
        descriptionAr: 'فندق عصري قريب من وسط دمشق مع غرف مريحة وخدمة استقبال طوال اليوم.',
        descriptionEn: 'A modern hotel near central Damascus with comfortable rooms and all-day reception.',
        category: 'hotel', addressAr: 'شارع أبو رمانة، دمشق', addressEn: 'Abu Rummaneh Street, Damascus',
        phone: '+963112410202', email: 'hello@barada-boutique.sy', website: 'https://barada-boutique.sy',
        latitude: 33.5178, longitude: 36.2892, status: 'approved',
        serviceDetails: { roomTypes: 'غرفة مزدوجة، جناح أعمال', priceRange: '220000-500000 SYP', amenities: 'موقف سيارات، إفطار، خدمة غرف' },
    },
    {
        _id: '507f1f77bcf86cd799439080', ownerId: '507f1f77bcf86cd799439051', placeId: '507f1f77bcf86cd799439080',
        nameAr: 'مطبخ نارنج الدمشقي', nameEn: 'Naranj Damascene Kitchen',
        descriptionAr: 'تجربة طعام سورية أصيلة بطابع عصري، مع أطباق موسمية وحلويات محلية.',
        descriptionEn: 'An authentic Syrian dining experience with a modern style, seasonal dishes, and local desserts.',
        category: 'restaurant', addressAr: 'باب شرقي، دمشق', addressEn: 'Bab Sharqi, Damascus',
        phone: '+963112410303', email: 'reserve@naranj-damascus.sy', website: 'https://naranj-damascus.sy',
        latitude: 33.5088, longitude: 36.321, status: 'approved',
        serviceDetails: { cuisine: 'سوري، نباتي، حلويات', priceRange: '65000-200000 SYP', reservation: 'طاولات ومناسبات خاصة' },
    },
    {
        _id: '507f1f77bcf86cd799439081', ownerId: '507f1f77bcf86cd799439052', placeId: '507f1f77bcf86cd799439081',
        nameAr: 'سفرة الشام', nameEn: 'Sofret Al-Sham',
        descriptionAr: 'مطعم عائلي بجوار الأسواق القديمة يقدم الفتات والمشاوي والفطور الدمشقي.',
        descriptionEn: 'A family restaurant near the old markets serving fatteh, grills, and Damascene breakfast.',
        category: 'restaurant', addressAr: 'سوق مدحت باشا، دمشق', addressEn: 'Midhat Pasha Souq, Damascus',
        phone: '+963112410404', email: 'book@sofret-alsham.sy', status: 'approved',
        serviceDetails: { cuisine: 'دمشقي، مشاوي، فطور', priceRange: '45000-140000 SYP', reservation: 'حجز طاولات' },
    },
    {
        _id: '507f1f77bcf86cd799439082', ownerId: '507f1f77bcf86cd799439053', placeId: '507f1f77bcf86cd799439082',
        nameAr: 'تجارب دمشق القديمة', nameEn: 'Old Damascus Experiences',
        descriptionAr: 'جولات طعام وتصوير وحرف يدوية ينظمها فريق محلي داخل المدينة القديمة.',
        descriptionEn: 'Food, photography, and craft tours in the Old City led by a local team.',
        category: 'experience', addressAr: 'المدينة القديمة، دمشق', addressEn: 'Old Damascus',
        phone: '+963112410505', email: 'hello@old-damascus-experiences.sy', status: 'approved',
        serviceDetails: { experiences: 'جولة طعام، تصوير، صناعة الصابون', priceRange: '75000-250000 SYP', availability: 'يومياً بالحجز' },
    },
];
exports.expandedProviderPlaces = [
    { _id: '507f1f77bcf86cd799439078', nameAr: 'بيت الشام التراثي', nameEn: 'Bayt Al-Sham Heritage Hotel', descriptionAr: 'إقامة تراثية هادئة في المدينة القديمة مع غرف دمشقية وفناء داخلي.', descriptionEn: 'A quiet heritage stay in the Old City with Damascene rooms and an inner courtyard.', category: 'hotel', addressAr: 'باب توما، دمشق', addressEn: 'Bab Touma, Damascus', latitude: 33.5141, longitude: 36.3191, openingHours: '24/7', entryFee: 0, contactPhone: '+963112410101', contactEmail: 'stay@bayt-alsham.sy', website: 'https://bayt-alsham.sy', averageRating: 4.7, totalReviews: 28, featuredImage: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?q=80&w=1200&auto=format&fit=crop', isActive: true, isProviderBusiness: true, providerBusinessId: '507f1f77bcf86cd799439069', serviceDetails: { roomTypes: 'غرفة تراثية، جناح عائلي', priceRange: '180000-420000 SYP', amenities: 'فطور دمشقي، واي فاي، فناء داخلي' } },
    { _id: '507f1f77bcf86cd799439079', nameAr: 'فندق بردى بوتيك', nameEn: 'Barada Boutique Hotel', descriptionAr: 'فندق عصري قريب من وسط دمشق مع غرف مريحة وخدمة استقبال طوال اليوم.', descriptionEn: 'A modern hotel near central Damascus with comfortable rooms and all-day reception.', category: 'hotel', addressAr: 'شارع أبو رمانة، دمشق', addressEn: 'Abu Rummaneh Street, Damascus', latitude: 33.5178, longitude: 36.2892, openingHours: '24/7', entryFee: 0, contactPhone: '+963112410202', contactEmail: 'hello@barada-boutique.sy', website: 'https://barada-boutique.sy', averageRating: 4.6, totalReviews: 21, featuredImage: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?q=80&w=1200&auto=format&fit=crop', isActive: true, isProviderBusiness: true, providerBusinessId: '507f1f77bcf86cd799439070', serviceDetails: { roomTypes: 'غرفة مزدوجة، جناح أعمال', priceRange: '220000-500000 SYP', amenities: 'موقف سيارات، إفطار، خدمة غرف' } },
    { _id: '507f1f77bcf86cd799439080', nameAr: 'مطبخ نارنج الدمشقي', nameEn: 'Naranj Damascene Kitchen', descriptionAr: 'تجربة طعام سورية أصيلة بطابع عصري، مع أطباق موسمية وحلويات محلية.', descriptionEn: 'An authentic Syrian dining experience with a modern style, seasonal dishes, and local desserts.', category: 'restaurant', addressAr: 'باب شرقي، دمشق', addressEn: 'Bab Sharqi, Damascus', latitude: 33.5088, longitude: 36.321, openingHours: '12:00-23:30', entryFee: 0, contactPhone: '+963112410303', contactEmail: 'reserve@naranj-damascus.sy', website: 'https://naranj-damascus.sy', averageRating: 4.8, totalReviews: 34, featuredImage: 'https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?q=80&w=1200&auto=format&fit=crop', isActive: true, isProviderBusiness: true, providerBusinessId: '507f1f77bcf86cd799439080', serviceDetails: { cuisine: 'سوري، نباتي، حلويات', priceRange: '65000-200000 SYP', reservation: 'طاولات ومناسبات خاصة' } },
    { _id: '507f1f77bcf86cd799439081', nameAr: 'سفرة الشام', nameEn: 'Sofret Al-Sham', descriptionAr: 'مطعم عائلي بجوار الأسواق القديمة يقدم الفتات والمشاوي والفطور الدمشقي.', descriptionEn: 'A family restaurant near the old markets serving fatteh, grills, and Damascene breakfast.', category: 'restaurant', addressAr: 'سوق مدحت باشا، دمشق', addressEn: 'Midhat Pasha Souq, Damascus', latitude: 33.5103, longitude: 36.282, openingHours: '08:00-23:00', entryFee: 0, contactPhone: '+963112410404', contactEmail: 'book@sofret-alsham.sy', averageRating: 4.5, totalReviews: 18, featuredImage: 'https://images.unsplash.com/photo-1552566626-52f8b828?q=80&w=1200&auto=format&fit=crop', isActive: true, isProviderBusiness: true, providerBusinessId: '507f1f77bcf86cd799439081', serviceDetails: { cuisine: 'دمشقي، مشاوي، فطور', priceRange: '45000-140000 SYP', reservation: 'حجز طاولات' } },
    { _id: '507f1f77bcf86cd799439082', nameAr: 'تجارب دمشق القديمة', nameEn: 'Old Damascus Experiences', descriptionAr: 'جولات طعام وتصوير وحرف يدوية ينظمها فريق محلي داخل المدينة القديمة.', descriptionEn: 'Food, photography, and craft tours in the Old City led by a local team.', category: 'experience', addressAr: 'المدينة القديمة، دمشق', addressEn: 'Old Damascus', latitude: 33.5137, longitude: 36.278, openingHours: 'يومياً بالحجز', entryFee: 0, contactPhone: '+963112410505', contactEmail: 'hello@old-damascus-experiences.sy', averageRating: 4.9, totalReviews: 26, featuredImage: 'https://images.unsplash.com/photo-1527631746610-bca00a040d60?q=80&w=1200&auto=format&fit=crop', isActive: true, isProviderBusiness: true, providerBusinessId: '507f1f77bcf86cd799439082', serviceDetails: { experiences: 'جولة طعام، تصوير، صناعة الصابون', priceRange: '75000-250000 SYP', availability: 'يومياً بالحجز' } },
];
