"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const itineraryController_1 = require("../controllers/itineraryController");
const router = express_1.default.Router();
console.log('itinerary handlers:', {
    createItinerary: itineraryController_1.createItinerary,
    getUserItineraries: itineraryController_1.getUserItineraries,
    getPublicItineraries: itineraryController_1.getPublicItineraries,
    getItinerary: itineraryController_1.getItinerary,
    updateItinerary: itineraryController_1.updateItinerary,
    deleteItinerary: itineraryController_1.deleteItinerary,
    likeItinerary: itineraryController_1.likeItinerary,
    addDayToItinerary: itineraryController_1.addDayToItinerary,
    addItemToDay: itineraryController_1.addItemToDay,
    shareItinerary: itineraryController_1.shareItinerary,
    copyItinerary: itineraryController_1.copyItinerary,
});
router.post('/', auth_1.protect, itineraryController_1.createItinerary);
router.get('/me', auth_1.protect, itineraryController_1.getUserItineraries);
router.get('/public', itineraryController_1.getPublicItineraries);
router.get('/:id', itineraryController_1.getItinerary);
router.put('/:id', auth_1.protect, itineraryController_1.updateItinerary);
router.delete('/:id', auth_1.protect, itineraryController_1.deleteItinerary);
router.post('/:id/like', auth_1.protect, itineraryController_1.likeItinerary);
router.post('/:id/days', auth_1.protect, itineraryController_1.addDayToItinerary);
router.post('/days/:dayId/items', auth_1.protect, itineraryController_1.addItemToDay);
router.get('/:id/share', itineraryController_1.shareItinerary);
router.post('/:id/copy', auth_1.protect, itineraryController_1.copyItinerary);
exports.default = router;
