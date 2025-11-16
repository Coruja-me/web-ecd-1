import { Router } from 'express';
import { SalesAnalysisController } from '../controllers/SalesAnalysisController';

const router = Router();

router.get('/products', SalesAnalysisController.compareProductsByDateRange);
router.get('/categories', SalesAnalysisController.compareCategoriesByDateRange);
router.get('/summary', SalesAnalysisController.getSalesSummary);

export default router;

