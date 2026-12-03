import { Router } from 'express';
import { createOrder, getPlans, paymentHistory, verifyPayment } from '../controllers/payment.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.get('/plans', getPlans);
router.post('/order', protect, createOrder);
router.post('/verify', protect, verifyPayment);
router.get('/history', protect, paymentHistory);

export default router;
