"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderController = void 0;
const sequelize_1 = require("sequelize");
const database_1 = require("../config/database");
const Order_1 = require("../models/Order");
const OrderItem_1 = require("../models/OrderItem");
const Product_1 = require("../models/Product");
const ExchangeCoupon_1 = require("../models/ExchangeCoupon");
exports.OrderController = {
    async getAll(req, res) {
        try {
            const { clientId } = req.query;
            const where = {};
            // Se for cliente, filtrar apenas seus pedidos e excluir CANCELADO (mas incluir DEVOLVIDO que será exibido como CANCELADO)
            if (clientId) {
                where.clientId = clientId;
                // Clientes não veem pedidos cancelados manualmente, mas veem devolvidos (como cancelados)
                where.status = { [sequelize_1.Op.ne]: 'CANCELADO' };
            }
            else {
                // Admin vê todos os pedidos, incluindo DEVOLVIDO e CANCELADO
            }
            const orders = await Order_1.Order.findAll({
                where,
                order: [['createdAt', 'DESC']],
                include: [
                    {
                        model: OrderItem_1.OrderItem,
                        as: 'items',
                        attributes: ['id', 'productId', 'titulo', 'quantidade', 'valorUnitario', 'subtotal'],
                    },
                ],
            });
            res.json(orders);
        }
        catch (error) {
            console.error('Erro ao buscar pedidos:', error);
            res.status(500).json({ message: 'Erro ao buscar pedidos', error });
        }
    },
    async getById(req, res) {
        try {
            const order = await Order_1.Order.findByPk(req.params.id, {
                include: [
                    {
                        model: OrderItem_1.OrderItem,
                        as: 'items',
                        attributes: ['id', 'productId', 'titulo', 'quantidade', 'valorUnitario', 'subtotal'],
                    },
                ],
            });
            if (!order) {
                return res.status(404).json({ message: 'Pedido não encontrado' });
            }
            res.json(order);
        }
        catch (error) {
            console.error('Erro ao buscar pedido:', error);
            res.status(500).json({ message: 'Erro ao buscar pedido', error });
        }
    },
    async create(req, res) {
        try {
            const { clientId, items, desconto, cupom, paymentStatus } = req.body;
            // Não desestruturar total como const, pois pode precisar ser reatribuído para cupons de troca
            let total = req.body.total || 0;
            if (!clientId || !items || !Array.isArray(items) || items.length === 0) {
                return res.status(400).json({ message: 'Dados do pedido inválidos' });
            }
            // Verificar estoque e criar pedido em transação
            const order = await database_1.sequelize.transaction(async (t) => {
                // Verificar estoque de cada item
                for (const item of items) {
                    const product = await Product_1.Product.findByPk(item.productId || item.cdId, { transaction: t });
                    if (!product) {
                        throw new Error(`Produto ${item.productId || item.cdId} não encontrado`);
                    }
                    if (product.estoque < item.quantidade) {
                        throw new Error(`Estoque insuficiente para ${product.titulo}`);
                    }
                }
                // Validar cupom de troca se fornecido
                let exchangeCoupon = null;
                if (cupom) {
                    // Se o cupom começa com TROCA, é um cupom de troca do backend
                    if (cupom.toUpperCase().startsWith('TROCA')) {
                        exchangeCoupon = await ExchangeCoupon_1.ExchangeCoupon.findOne({
                            where: { code: cupom.toUpperCase() },
                        });
                        if (!exchangeCoupon) {
                            throw new Error('Cupom de troca não encontrado');
                        }
                        if (exchangeCoupon.used) {
                            throw new Error('Cupom de troca já foi utilizado');
                        }
                        if (exchangeCoupon.clientId !== Number(clientId)) {
                            throw new Error('Cupom de troca não pertence a este cliente');
                        }
                        // Marcar cupom como usado
                        exchangeCoupon.used = true;
                        await exchangeCoupon.save({ transaction: t });
                    }
                    // CUPOMTROCA (sistema antigo) é validado no frontend via localStorage
                }
                // Calcular desconto se for cupom de troca (apenas para cupons TROCA)
                let descontoFinal = desconto || 0;
                if (exchangeCoupon && exchangeCoupon.value) {
                    const couponValue = Number(exchangeCoupon.value);
                    descontoFinal = Math.min(couponValue, total); // Não pode ser maior que o total
                    // Para cupom de troca, recalcular o total
                    total = total - descontoFinal;
                }
                // Para outros cupons (como COMPRA1), o frontend já envia total e desconto corretos
                // Não recalcular para evitar aplicar desconto duas vezes
                // Criar pedido
                const newOrder = await Order_1.Order.create({
                    clientId,
                    total: total, // Usar o total calculado (já com desconto aplicado para cupons de troca)
                    desconto: descontoFinal,
                    cupom: cupom || null,
                    status: 'EM PROCESSAMENTO',
                    paymentStatus: paymentStatus || 'PENDENTE',
                }, { transaction: t });
                // Criar itens e baixar estoque
                for (const item of items) {
                    await OrderItem_1.OrderItem.create({
                        orderId: newOrder.id,
                        productId: item.productId || item.cdId,
                        titulo: item.titulo,
                        quantidade: item.quantidade,
                        valorUnitario: item.valorUnitario,
                        subtotal: item.subtotal || item.valorUnitario * item.quantidade,
                    }, { transaction: t });
                    // Baixar estoque
                    const product = await Product_1.Product.findByPk(item.productId || item.cdId, { transaction: t });
                    if (product) {
                        product.estoque = Math.max(0, product.estoque - item.quantidade);
                        await product.save({ transaction: t });
                    }
                }
                return newOrder;
            });
            // Buscar pedido completo com itens
            const orderWithItems = await Order_1.Order.findByPk(order.id, {
                include: [
                    {
                        model: OrderItem_1.OrderItem,
                        as: 'items',
                    },
                ],
            });
            res.status(201).json(orderWithItems);
        }
        catch (error) {
            console.error('Erro ao criar pedido:', error);
            res.status(500).json({ message: error.message || 'Erro ao criar pedido', error });
        }
    },
    async updateStatus(req, res) {
        try {
            const { status, paymentStatus } = req.body;
            const order = await Order_1.Order.findByPk(req.params.id);
            if (!order) {
                return res.status(404).json({ message: 'Pedido não encontrado' });
            }
            if (status)
                order.status = status;
            if (paymentStatus)
                order.paymentStatus = paymentStatus;
            await order.save();
            // Retornar pedido completo com itens
            const orderWithItems = await Order_1.Order.findByPk(order.id, {
                include: [
                    {
                        model: OrderItem_1.OrderItem,
                        as: 'items',
                        attributes: ['id', 'productId', 'titulo', 'quantidade', 'valorUnitario', 'subtotal'],
                    },
                ],
            });
            res.json(orderWithItems);
        }
        catch (error) {
            console.error('Erro ao atualizar status do pedido:', error);
            res.status(500).json({ message: 'Erro ao atualizar status do pedido', error });
        }
    },
    async delete(req, res) {
        try {
            const order = await Order_1.Order.findByPk(req.params.id);
            if (!order) {
                return res.status(404).json({ message: 'Pedido não encontrado' });
            }
            // Soft delete - marca como cancelado para que não apareça na lista
            await order.update({
                status: 'CANCELADO',
                paymentStatus: order.paymentStatus === 'APROVADO' ? 'ESTORNADO' : order.paymentStatus
            });
            res.json({ message: 'Pedido excluído com sucesso' });
        }
        catch (error) {
            console.error('Erro ao excluir pedido:', error);
            res.status(500).json({ message: 'Erro ao excluir pedido', error });
        }
    },
};
