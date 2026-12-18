"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatTourismContext = exports.retrieveTourismContext = void 0;
const models_1 = require("../models");
const MAX_CONTEXT_PLACES = 8;
const MAX_QUERY_LENGTH = 400;
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const getQueryTerms = (query) => query
    .slice(0, MAX_QUERY_LENGTH)
    .split(/[\s،,؟?!؛;.:/\\()[\]{}"'-]+/)
    .map((term) => term.trim())
    .filter((term) => term.length >= 2)
    .filter((term, index, terms) => terms.indexOf(term) === index)
    .slice(0, 12);
const retrieveTourismContext = async (query) => {
    const terms = getQueryTerms(query);
    const searchableFields = [
        'nameAr',
        'nameEn',
        'descriptionAr',
        'descriptionEn',
        'category',
        'addressAr',
        'addressEn',
    ];
    const filter = { isActive: { $ne: false } };
    if (terms.length > 0) {
        filter.$or = terms.flatMap((term) => searchableFields.map((field) => ({
            [field]: { $regex: escapeRegex(term), $options: 'i' },
        })));
    }
    const places = await models_1.Place.find(filter)
        .select('nameAr nameEn descriptionAr descriptionEn category addressAr addressEn openingHours entryFee averageRating totalReviews')
        .sort({ averageRating: -1, totalReviews: -1 })
        .limit(MAX_CONTEXT_PLACES)
        .lean();
    return places.map((place) => ({
        id: place._id.toString(),
        nameAr: place.nameAr,
        nameEn: place.nameEn,
        descriptionAr: place.descriptionAr,
        descriptionEn: place.descriptionEn,
        category: place.category,
        addressAr: place.addressAr,
        addressEn: place.addressEn,
        openingHours: place.openingHours,
        entryFee: place.entryFee,
        averageRating: place.averageRating,
        totalReviews: place.totalReviews,
    }));
};
exports.retrieveTourismContext = retrieveTourismContext;
const formatTourismContext = (places) => {
    if (places.length === 0) {
        return 'لا توجد أماكن مطابقة في قاعدة بيانات المشروع لهذا السؤال.';
    }
    return places
        .map((place, index) => {
        var _a, _b;
        const details = [
            `الاسم العربي: ${place.nameAr}`,
            `الاسم الإنكليزي: ${place.nameEn}`,
            `الفئة: ${place.category}`,
            place.descriptionAr ? `الوصف: ${place.descriptionAr}` : '',
            place.addressAr ? `العنوان: ${place.addressAr}` : '',
            place.openingHours ? `ساعات العمل: ${place.openingHours}` : '',
            place.entryFee !== undefined ? `رسم الدخول: ${place.entryFee}` : '',
            `التقييم: ${(_a = place.averageRating) !== null && _a !== void 0 ? _a : 0}/5 (${(_b = place.totalReviews) !== null && _b !== void 0 ? _b : 0} مراجعة)`,
        ].filter(Boolean);
        return `${index + 1}. ${details.join(' | ')}`;
    })
        .join('\n');
};
exports.formatTourismContext = formatTourismContext;
