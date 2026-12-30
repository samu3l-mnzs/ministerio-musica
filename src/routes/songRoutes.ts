import { Router } from 'express';
import * as songController from '../controllers/songController';
import { requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Rotas públicas (visitantes e membros apenas visualizam)
router.get('/months', songController.getMonths);
router.get('/', songController.getAll);
router.get('/:id', songController.getOne);

// Rotas exclusivas do Administrador
router.post('/', requireAdmin, songController.create);
router.put('/:id', requireAdmin, songController.update);
router.delete('/:id', requireAdmin, songController.remove);

export default router;