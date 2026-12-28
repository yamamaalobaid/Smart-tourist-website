"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isTrustedPlaceImage = void 0;
exports.sanitizePlaceImage = sanitizePlaceImage;
exports.seedPlaceGalleries = seedPlaceGalleries;
const PlaceImage_mongo_1 = __importDefault(require("../models/PlaceImage.mongo"));
const TRUSTED_IMAGE_HOSTS = [
    'upload.wikimedia.org',
    'commons.wikimedia.org',
];
const isTrustedPlaceImage = (imageUrl) => {
    if (!imageUrl)
        return false;
    try {
        const url = new URL(imageUrl);
        return TRUSTED_IMAGE_HOSTS.includes(url.hostname);
    }
    catch {
        return false;
    }
};
exports.isTrustedPlaceImage = isTrustedPlaceImage;
function sanitizePlaceImage(place) {
    if (place.featuredImage && !(0, exports.isTrustedPlaceImage)(place.featuredImage)) {
        const { featuredImage: _removed, ...withoutUnverifiedImage } = place;
        return withoutUnverifiedImage;
    }
    return place;
}
async function seedPlaceGalleries(places, uploaderId, now) {
    const placeIds = places.map((place) => place._id);
    const existing = await PlaceImage_mongo_1.default.find({ placeId: { $in: placeIds } }).lean();
    const existingByPlace = new Map();
    existing.forEach((image) => {
        if (!(0, exports.isTrustedPlaceImage)(image.imageUrl))
            return;
        const key = image.placeId.toString();
        const list = existingByPlace.get(key) || [];
        list.push(image);
        existingByPlace.set(key, list);
    });
    const additions = [];
    places.forEach((place) => {
        const current = existingByPlace.get(place._id.toString()) || [];
        const knownUrls = new Set(current.map((image) => image.imageUrl));
        if (place.featuredImage
            && (0, exports.isTrustedPlaceImage)(place.featuredImage)
            && !current.some((image) => image.isPrimary)
            && !knownUrls.has(place.featuredImage)) {
            additions.push({
                placeId: place._id,
                imageUrl: place.featuredImage,
                captionAr: `${place.nameAr} - الصورة الرئيسية`,
                captionEn: `${place.nameEn} - Featured image`,
                isPrimary: true,
                displayOrder: 1,
                uploadedBy: uploaderId,
                createdAt: now,
                updatedAt: now,
            });
        }
    });
    if (additions.length) {
        await PlaceImage_mongo_1.default.insertMany(additions);
    }
    return additions.length;
}
