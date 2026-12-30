import { Router } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import * as songController from '../controllers/songController';
import { requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Rotas públicas (visitantes e membros apenas visualizam)
router.get('/months', asyncHandler(songController.getMonths));
router.get('/', asyncHandler(songController.getAll));
router.get('/:id', asyncHandler(songController.getOne));

// Rotas exclusivas do Administrador
router.post('/', requireAdmin, asyncHandler(songController.create));
router.put('/:id', requireAdmin, asyncHandler(songController.update));
router.delete('/:id', requireAdmin, asyncHandler(songController.remove));

export default router;