import { Router } from 'express';
import { asyncHandler } from '../middlewares/asyncHandler';
import { suggestionLimiter } from '../middlewares/rateLimit';
import * as suggestionController from '../controllers/suggestionController';
import { requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Membros podem enviar sugestões sem login
router.post('/', suggestionLimiter, asyncHandler(suggestionController.create));

// Apenas o Administrador visualiza, atualiza status e exclui sugestões
router.get('/', requireAdmin, asyncHandler(suggestionController.getAll));
router.patch('/:id', requireAdmin, asyncHandler(suggestionController.updateStatus));
router.delete('/:id', requireAdmin, asyncHandler(suggestionController.remove));

export default router;