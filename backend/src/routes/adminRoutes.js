"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const adminController_1 = require("../controllers/adminController");
const businessController_1 = require("../controllers/businessController");
const referenceDataController_1 = require("../controllers/referenceDataController");
const placeController_1 = require("../controllers/placeController");
const router = express_1.default.Router();
// All routes here require being logged in and having the 'admin' role
router.use(auth_1.protect);
router.use((0, auth_1.authorize)('admin'));
// User routes
router.get('/users', adminController_1.getAllUsers);
router.put('/users/:id', adminController_1.updateUser);
router.delete('/users/:id', adminController_1.deleteUser);
// Place routes
router.get('/places', adminController_1.getAllPlaces);
router.post('/places', adminController_1.createPlace);
router.put('/places/:id', adminController_1.updatePlace);
router.delete('/places/:id', adminController_1.deletePlace);
// Review routes
router.get('/reviews', adminController_1.getAllReviews);
router.delete('/reviews/:id', adminController_1.deleteReview);
// Booking routes
router.get('/bookings', adminController_1.getAllBookings);
router.patch('/bookings/:id/status', adminController_1.updateBookingStatus);
router.get('/businesses', businessController_1.listBusinesses);
router.patch('/businesses/:id/status', businessController_1.updateBusinessStatus);
router.get('/reference-data', referenceDataController_1.listReferenceData);
router.put('/reference-data', referenceDataController_1.upsertReferenceData);
router.delete('/reference-data/:id', referenceDataController_1.deleteReferenceData);
router.get('/place-images', placeController_1.listPlaceImagesForModeration);
router.patch('/place-images/:imageId', placeController_1.moderatePlaceImage);
exports.default = router;
