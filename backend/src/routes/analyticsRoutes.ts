import express from 'express';
import { recordEvent, getAnalyticsSummary } from '../controllers/analyticsController';
import { protect, authorize } from '../middleware/auth';

const router = express.Router();
router.post('/events', recordEvent);
router.get('/summary', protect, authorize('admin'), getAnalyticsSummary);

export default router;
