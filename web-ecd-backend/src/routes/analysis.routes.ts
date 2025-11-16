import { Router } from 'express';
import { SalesAnalysisController } from '../controllers/SalesAnalysisController';

const router = Router();

// RF0055 - Análise de vendas
router.get('/products', SalesAnalysisController.compareProductsByDateRange);
router.get('/categories', SalesAnalysisController.compareCategoriesByDateRange);
router.get('/summary', SalesAnalysisController.getSalesSummary);

export default router;

