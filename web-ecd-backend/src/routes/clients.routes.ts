import { Router } from 'express';
import { ClientController } from '../controllers/ClientController';

const router = Router();

router.get('/', ClientController.getAll);
router.get('/:id', ClientController.getById); // ✅ buscar cliente por ID
router.post('/', ClientController.create);
router.put('/:id', ClientController.update);
router.delete('/:id', ClientController.delete);

export default router;
