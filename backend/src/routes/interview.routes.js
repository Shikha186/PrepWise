import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { completeInterview, getInterview, getStats, listInterviews, startInterview, submitAnswer } from '../controllers/interview.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

// AI calls cost money, so cap them per IP.
const aiLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { message: 'You are going too fast. Wait a minute and try again.' } });

router.get('/', listInterviews);
router.get('/stats', getStats); // must come before '/:id'
router.post('/start', aiLimiter, startInterview);
router.get('/:id', getInterview);
router.post('/:id/answer', aiLimiter, submitAnswer);
router.post('/:id/complete', aiLimiter, completeInterview);

export default router;
