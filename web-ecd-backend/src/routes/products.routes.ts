import { Router } from 'express';
import { ProductController } from '../controllers/ProductController';

const router = Router();

router.get('/', ProductController.getAll); // Para clientes (apenas ativos)
router.get('/admin', ProductController.getAllAdmin); // Para admin (todos)
router.get('/:id', ProductController.getById);
router.post('/', ProductController.create);
router.put('/:id', ProductController.update);
router.delete('/:id', ProductController.delete);
router.patch('/:id/stock', ProductController.updateStock);

export default router;

