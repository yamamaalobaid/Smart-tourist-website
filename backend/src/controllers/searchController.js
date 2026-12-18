"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.advancedSearch = void 0;
const models_1 = require("../models");
const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (deg) => deg * (Math.PI / 180);
    const R = 6371; // Earth radius km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};
// بحث متقدم في الأماكن
const advancedSearch = async (req, res) => {
    try {
        const { query, categories, minRating, maxRating, minPrice, maxPrice, latitude, longitude, radius = 5, sortBy = 'relevance', page = 1, limit = 20, } = req.query;
        const filter = { isActive: true };
        if (query) {
            const regex = new RegExp(String(query), 'i');
            filter.$or = [
                { nameAr: regex },
                { nameEn: regex },
                { descriptionAr: regex },
                { descriptionEn: regex },
                { addressAr: regex },
                { addressEn: regex },
            ];
        }
        if (categories) {
            filter.category = { $in: categories.split(',') };
        }
        if (minRating || maxRating) {
            filter.averageRating = {};
            if (minRating)
                filter.averageRating.$gte = parseFloat(minRating);
            if (maxRating)
                filter.averageRating.$lte = parseFloat(maxRating);
        }
        if (minPrice || maxPrice) {
            filter.entryFee = {};
            if (minPrice)
                filter.entryFee.$gte = parseFloat(minPrice);
            if (maxPrice)
                filter.entryFee.$lte = parseFloat(maxPrice);
        }
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const pageSize = Math.max(1, parseInt(limit, 10) || 20);
        const skip = (pageNum - 1) * pageSize;
        let sortCondition = { averageRating: -1, totalReviews: -1 };
        const includeDistance = latitude !== undefined && longitude !== undefined;
        let currentLat = 0;
        let currentLon = 0;
        let queryRadius = Number(radius);
        if (includeDistance) {
            currentLat = parseFloat(latitude);
            currentLon = parseFloat(longitude);
        }
        switch (sortBy) {
            case 'distance':
                if (includeDistance) {
                    sortCondition = { distance: 1 };
                }
                break;
            case 'rating':
                sortCondition = { averageRating: -1, totalReviews: -1 };
                break;
            case 'price_low':
                sortCondition = { entryFee: 1 };
                break;
            case 'price_high':
                sortCondition = { entryFee: -1 };
                break;
            case 'popular':
                sortCondition = { totalReviews: -1 };
                break;
            default:
                sortCondition = { averageRating: -1, totalReviews: -1 };
                break;
        }
        const count = await models_1.Place.countDocuments(filter);
        let places = await models_1.Place.find(filter)
            .skip(skip)
            .limit(pageSize)
            .lean();
        if (includeDistance) {
            places = places.map((place) => {
                if (place.latitude != null && place.longitude != null) {
                    place.distance = calculateDistanceKm(currentLat, currentLon, place.latitude, place.longitude);
                }
                else {
                    place.distance = Number.MAX_VALUE;
                }
                return place;
            });
            if (queryRadius >= 0) {
                places = places.filter((place) => place.distance <= queryRadius);
            }
        }
        if (sortBy === 'distance' && includeDistance) {
            places.sort((a, b) => (a.distance || 0) - (b.distance || 0));
        }
        else if (sortBy === 'relevance' && query) {
            places.sort((a, b) => {
                var _a, _b, _c, _d;
                const aScore = ((((_a = a.nameAr) === null || _a === void 0 ? void 0 : _a.toLowerCase().includes(String(query).toLowerCase())) ? 1 : 0) +
                    (((_b = a.nameEn) === null || _b === void 0 ? void 0 : _b.toLowerCase().includes(String(query).toLowerCase())) ? 1 : 0));
                const bScore = ((((_c = b.nameAr) === null || _c === void 0 ? void 0 : _c.toLowerCase().includes(String(query).toLowerCase())) ? 1 : 0) +
                    (((_d = b.nameEn) === null || _d === void 0 ? void 0 : _d.toLowerCase().includes(String(query).toLowerCase())) ? 1 : 0));
                if (aScore !== bScore)
                    return bScore - aScore;
                if (a.averageRating !== b.averageRating)
                    return b.averageRating - a.averageRating;
                return b.totalReviews - a.totalReviews;
            });
        }
        else {
            places.sort((a, b) => {
                var _a, _b, _c, _d;
                for (const key of Object.keys(sortCondition)) {
                    const direction = sortCondition[key] === 1 ? 1 : -1;
                    if (((_a = a[key]) !== null && _a !== void 0 ? _a : 0) < ((_b = b[key]) !== null && _b !== void 0 ? _b : 0))
                        return -direction;
                    if (((_c = a[key]) !== null && _c !== void 0 ? _c : 0) > ((_d = b[key]) !== null && _d !== void 0 ? _d : 0))
                        return direction;
                }
                return 0;
            });
        }
        const placeIds = places.map((place) => place._id);
        const primaryImages = await models_1.PlaceImage.find({ placeId: { $in: placeIds }, isPrimary: true }).lean();
        const imageMap = new Map(primaryImages.map((img) => [img.placeId.toString(), img]));
        const placesWithImages = places.map((place) => ({
            ...place,
            images: imageMap.has(place._id.toString()) ? [imageMap.get(place._id.toString())] : [],
        }));
        res.json({
            success: true,
            count,
            pagination: {
                page: pageNum,
                limit: pageSize,
                totalPages: Math.ceil(count / pageSize),
            },
            data: placesWithImages,
        });
    }
    catch (error) {
        console.error('Advanced search error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء البحث',
        });
    }
};
exports.advancedSearch = advancedSearch;
