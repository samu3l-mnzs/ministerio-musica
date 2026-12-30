import { Router } from 'express';
import { login, me } from '../controllers/authController';
import { requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

router.post('/login', login);
router.get('/me', requireAdmin, me);

export default router;