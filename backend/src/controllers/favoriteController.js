"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFavorites = void 0;
const models_1 = require("../models");
// الحصول على المفضلة
const getFavorites = async (req, res) => {
    try {
        const userId = req.user.id;
        const { category, page = 1, limit = 20 } = req.query;
        const filter = { userId };
        if (category) {
            filter.category = category;
        }
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.max(1, parseInt(limit, 10) || 20);
        const offset = (pageNum - 1) * limitNum;
        const count = await models_1.Favorite.countDocuments(filter);
        const favorites = await models_1.Favorite.find(filter)
            .sort({ createdAt: -1 })
            .skip(offset)
            .limit(limitNum)
            .lean();
        const placeIds = favorites.map((fav) => fav.placeId);
        const places = await models_1.Place.find({ _id: { $in: placeIds }, isActive: true }).lean();
        const placeMap = new Map(places.map((p) => [p._id.toString(), p]));
        const images = await models_1.PlaceImage.find({ placeId: { $in: placeIds }, isPrimary: true }).lean();
        const imageMap = new Map(images.map((img) => [img.placeId.toString(), img]));
        const formattedFavorites = favorites.map((fav) => {
            var _a;
            const place = placeMap.get((_a = fav.placeId) === null || _a === void 0 ? void 0 : _a.toString());
            return {
                ...fav,
                place: place ? {
                    ...place,
                    mainImage: imageMap.get(place._id.toString()) || null,
                } : null,
            };
        });
        const byCategoryAgg = await models_1.Favorite.aggregate([
            { $match: { userId: userId } },
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $project: { _id: 0, category: '$_id', count: 1 } }
        ]);
        res.json({
            success: true,
            count,
            byCategory: byCategoryAgg,
            pagination: {
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(count / limitNum),
            },
            data: formattedFavorites,
        });
    }
    catch (error) {
        console.error('Get favorites error:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء جلب المفضلة',
        });
    }
};
exports.getFavorites = getFavorites;
