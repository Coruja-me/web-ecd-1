"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductController = void 0;
const Product_1 = require("../models/Product");
exports.ProductController = {
    async getAll(req, res) {
        try {
            const products = await Product_1.Product.findAll({ where: { ativo: true } });
            res.json(products);
        }
        catch (error) {
            console.error('Erro ao buscar produtos:', error);
            res.status(500).json({ message: 'Erro ao buscar produtos', error });
        }
    },
    async getAllAdmin(req, res) {
        try {
            const products = await Product_1.Product.findAll();
            res.json(products);
        }
        catch (error) {
            console.error('Erro ao buscar produtos:', error);
            res.status(500).json({ message: 'Erro ao buscar produtos', error });
        }
    },
    async getById(req, res) {
        try {
            const product = await Product_1.Product.findByPk(req.params.id);
            if (!product) {
                return res.status(404).json({ message: 'Produto não encontrado' });
            }
            res.json(product);
        }
        catch (error) {
            console.error('Erro ao buscar produto:', error);
            res.status(500).json({ message: 'Erro ao buscar produto', error });
        }
    },
    async create(req, res) {
        try {
            const product = await Product_1.Product.create(req.body);
            res.status(201).json(product);
        }
        catch (error) {
            console.error('Erro ao criar produto:', error);
            res.status(500).json({ message: 'Erro ao criar produto', error });
        }
    },
    async update(req, res) {
        try {
            const product = await Product_1.Product.findByPk(req.params.id);
            if (!product) {
                return res.status(404).json({ message: 'Produto não encontrado' });
            }
            await product.update(req.body);
            res.json(product);
        }
        catch (error) {
            console.error('Erro ao atualizar produto:', error);
            res.status(500).json({ message: 'Erro ao atualizar produto', error });
        }
    },
    async delete(req, res) {
        try {
            const product = await Product_1.Product.findByPk(req.params.id);
            if (!product) {
                return res.status(404).json({ message: 'Produto não encontrado' });
            }
            // Soft delete - apenas marca como inativo
            await product.update({ ativo: false });
            res.json({ message: 'Produto excluído com sucesso' });
        }
        catch (error) {
            console.error('Erro ao excluir produto:', error);
            res.status(500).json({ message: 'Erro ao excluir produto', error });
        }
    },
    async updateStock(req, res) {
        try {
            const { quantidade, operation } = req.body; // operation: 'increase' | 'decrease'
            const product = await Product_1.Product.findByPk(req.params.id);
            if (!product) {
                return res.status(404).json({ message: 'Produto não encontrado' });
            }
            const currentStock = Number(product.estoque);
            const qty = Number(quantidade);
            if (operation === 'decrease') {
                product.estoque = Math.max(0, currentStock - qty);
            }
            else if (operation === 'increase') {
                product.estoque = currentStock + qty;
            }
            await product.save();
            res.json(product);
        }
        catch (error) {
            console.error('Erro ao atualizar estoque:', error);
            res.status(500).json({ message: 'Erro ao atualizar estoque', error });
        }
    },
};
