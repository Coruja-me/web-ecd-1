"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ProductController_1 = require("../controllers/ProductController");
const router = (0, express_1.Router)();
router.get('/', ProductController_1.ProductController.getAll); // Para clientes (apenas ativos)
router.get('/admin', ProductController_1.ProductController.getAllAdmin); // Para admin (todos)
router.get('/:id', ProductController_1.ProductController.getById);
router.post('/', ProductController_1.ProductController.create);
router.put('/:id', ProductController_1.ProductController.update);
router.delete('/:id', ProductController_1.ProductController.delete);
router.patch('/:id/stock', ProductController_1.ProductController.updateStock);
exports.default = router;
