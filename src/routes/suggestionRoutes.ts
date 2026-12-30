import { Router } from 'express';
import * as suggestionController from '../controllers/suggestionController';
import { requireAdmin } from '../middlewares/authMiddleware';

const router = Router();

// Membros podem enviar sugestões sem login
router.post('/', suggestionController.create);

// Apenas o Administrador visualiza, atualiza status e exclui sugestões
router.get('/', requireAdmin, suggestionController.getAll);
router.patch('/:id', requireAdmin, suggestionController.updateStatus);
router.delete('/:id', requireAdmin, suggestionController.remove);

export default router;