import express from 'express';
import { protect } from '../middleware/auth';
import {
  getEmergencyInfo,
  getEmergencyCallLink,
  searchShopping,
  createShoppingOrder,
  getTransportOptions,
  bookTransport,
  getNearbyHealthFacilities,
  addMedicationSchedule,
  getMedicationSchedules,
  updateMedicationSchedule,
  deleteMedicationSchedule,
  getRequiredVaccinations,
  requestLuggageDelivery,
  trackLuggage,
  getLuggageRequests,
  getUserServiceRequests,
  cancelServiceRequest,
  respondToShoppingQuote,
  getAnalyticsReport,
  getPersonalRecommendations,
  getTimeMirror,
  searchHotels,
  convertCurrency,
  generateItinerary,
  evaluateItinerary,
} from '../controllers/travelAssistantController';

const router = express.Router();

router.get('/emergency', getEmergencyInfo);
router.get('/emergency/call', getEmergencyCallLink);
router.get('/shopping', searchShopping);
router.post('/shopping/orders', protect, createShoppingOrder);
router.get('/transport/options', getTransportOptions);
router.post('/transport/book', protect, bookTransport);
router.get('/health/nearby', getNearbyHealthFacilities);
router.post('/health/medications', protect, addMedicationSchedule);
router.get('/health/medications', protect, getMedicationSchedules);
router.put('/health/medications/:id', protect, updateMedicationSchedule);
router.delete('/health/medications/:id', protect, deleteMedicationSchedule);
router.get('/health/vaccines', getRequiredVaccinations);
router.post('/luggage/request', protect, requestLuggageDelivery);
router.get('/luggage', protect, getLuggageRequests);
router.get('/luggage/:id/track', protect, trackLuggage);
router.get('/requests', protect, getUserServiceRequests);
router.patch('/requests/:id/cancel', protect, cancelServiceRequest);
router.patch('/shopping/orders/:id/quote-response', protect, respondToShoppingQuote);
router.get('/analytics/report', protect, getAnalyticsReport);
router.get('/analytics/recommendations', protect, getPersonalRecommendations);
router.get('/time-mirror/:placeId', getTimeMirror);
router.get('/hotels', searchHotels);
router.get('/currency/convert', convertCurrency);
router.post('/currency/convert', convertCurrency);
router.post('/itinerary/generate', protect, generateItinerary);
router.post('/itinerary/evaluate', protect, evaluateItinerary);

export default router;
