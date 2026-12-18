"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const placeController_1 = require("../controllers/placeController");
const auth_1 = require("../middleware/auth");
const router = express_1.default.Router();
router.route('/')
    .get(placeController_1.getPlaces)
    .post(auth_1.protect, (0, auth_1.authorize)('admin'), placeController_1.createPlace);
router.route('/:id')
    .get(placeController_1.getPlaceById)
    .put(auth_1.protect, (0, auth_1.authorize)('admin'), placeController_1.updatePlace)
    .delete(auth_1.protect, (0, auth_1.authorize)('admin'), placeController_1.deletePlace);
router.post('/:id/images', auth_1.protect, placeController_1.addPlaceImage);
// Favorites routes
router.post('/:id/favorites', auth_1.protect, placeController_1.addToFavorites);
router.delete('/:id/favorites', auth_1.protect, placeController_1.removeFromFavorites);
// Reviews routes
router.route('/:id/reviews')
    .get(placeController_1.getReviews)
    .post(auth_1.protect, placeController_1.addReview);
router.put('/:id/reviews/:reviewId', auth_1.protect, placeController_1.updateReview);
router.delete('/:id/reviews/:reviewId', auth_1.protect, placeController_1.deleteReview);
exports.default = router;
