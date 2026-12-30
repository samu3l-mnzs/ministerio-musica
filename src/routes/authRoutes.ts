import { Router } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { loginLimiter } from '../middlewares/rateLimit';
import { login, me } from '../controllers/authController';
import { requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.post('/login', loginLimiter, asyncHandler(login));
router.get('/me', requireAdmin, me);

export default router;