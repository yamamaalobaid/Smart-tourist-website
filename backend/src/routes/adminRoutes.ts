import express from 'express';
import { protect, authorize } from '../middleware/auth';
import {
  getAllUsers,
  updateUser,
  deleteUser,
  getAllPlaces,
  getPlaceForAdmin,
  createPlace,
  updatePlace,
  deletePlace,
  getAllReviews,
  deleteReview,
  getAllBookings,
  updateBookingStatus,
} from '../controllers/adminController';
import { listBusinesses, updateBusinessStatus } from '../controllers/businessController';
import { listReferenceData, upsertReferenceData, deleteReferenceData } from '../controllers/referenceDataController';
import { listPlaceImagesForModeration, moderatePlaceImage } from '../controllers/placeController';

const router = express.Router();

// All routes here require being logged in and having the 'admin' role
router.use(protect);
router.use(authorize('admin'));

// User routes
router.get('/users', getAllUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Place routes
router.get('/places', getAllPlaces);
router.post('/places', createPlace);
router.get('/places/:id', getPlaceForAdmin);
router.put('/places/:id', updatePlace);
router.delete('/places/:id', deletePlace);

// Review routes
router.get('/reviews', getAllReviews);
router.delete('/reviews/:id', deleteReview);

// Booking routes
router.get('/bookings', getAllBookings);
router.patch('/bookings/:id/status', updateBookingStatus);
router.get('/businesses', listBusinesses);
router.patch('/businesses/:id/status', updateBusinessStatus);
router.get('/reference-data', listReferenceData);
router.put('/reference-data', upsertReferenceData);
router.delete('/reference-data/:id', deleteReferenceData);
router.get('/place-images', listPlaceImagesForModeration);
router.patch('/place-images/:imageId', moderatePlaceImage);

export default router;
