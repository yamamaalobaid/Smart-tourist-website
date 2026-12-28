import express from 'express';
import { protect } from '../middleware/auth';
import { createPaymentSession, getPaymentDetails } from '../controllers/paymentController';

const router = express.Router();
router.post('/create-session', protect, createPaymentSession);
router.get('/booking/:bookingId', protect, getPaymentDetails);

export default router;
