import express from 'express';
import { protect } from '../middleware/auth';
import {
  createBooking,
  getUserBookings,
  getBookingById,
  cancelBooking,
  submitShamCashTransfer,
} from '../controllers/bookingController';

const router = express.Router();

router.use(protect);

router.get('/', getUserBookings);
router.get('/:id', getBookingById);
router.post('/', createBooking);
router.post('/:id/sham-cash-transfer', submitShamCashTransfer);
router.put('/:id/cancel', cancelBooking);

export default router;
