"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReturnController = void 0;
const database_1 = require("../config/database");
const Return_1 = require("../models/Return");
const ReturnItem_1 = require("../models/ReturnItem");
const Order_1 = require("../models/Order");
const OrderItem_1 = require("../models/OrderItem");
const Product_1 = require("../models/Product");
exports.ReturnController = {
    async getAll(req, res) {
        try {
            const { clientId, status } = req.query;
            const where = {};
            if (clientId) {
                where.clientId = clientId;
            }
            if (status) {
                where.status = status;
            }
            const returns = await Return_1.Return.findAll({
                where,
                order: [['createdAt', 'DESC']],
            });
            // Carregar itens e pedidos manualmente
            for (const returnRequest of returns) {
                returnRequest.items = await ReturnItem_1.ReturnItem.findAll({
                    where: { returnId: returnRequest.id }
                });
                returnRequest.order = await Order_1.Order.findByPk(returnRequest.orderId, {
                    attributes: ['id', 'total', 'status', 'paymentStatus']
                });
            }
            res.json(returns);
        }
        catch (error) {
            console.error('Erro ao buscar devoluções:', error);
            res.status(500).json({ message: 'Erro ao buscar devoluções', error });
        }
    },
    async getById(req, res) {
        try {
            const returnRequest = await Return_1.Return.findByPk(req.params.id);
            if (returnRequest) {
                returnRequest.items = await ReturnItem_1.ReturnItem.findAll({
                    where: { returnId: returnRequest.id }
                });
                returnRequest.order = await Order_1.Order.findByPk(returnRequest.orderId);
            }
            if (!returnRequest) {
                return res.status(404).json({ message: 'Devolução não encontrada' });
            }
            res.json(returnRequest);
        }
        catch (error) {
            console.error('Erro ao buscar devolução:', error);
            res.status(500).json({ message: 'Erro ao buscar devolução', error });
        }
    },
    async create(req, res) {
        try {
            const { orderId, clientId, motivo, observacoes, items } = req.body;
            if (!orderId || !clientId || !motivo || !items || !Array.isArray(items) || items.length === 0) {
                return res.status(400).json({ message: 'Dados da devolução inválidos' });
            }
            // Verificar se o pedido existe e pertence ao cliente
            const order = await Order_1.Order.findByPk(orderId);
            if (!order) {
                return res.status(404).json({ message: 'Pedido não encontrado' });
            }
            if (order.clientId !== Number(clientId)) {
                return res.status(403).json({ message: 'Pedido não pertence ao cliente' });
            }
            // Verificar se o pedido está em status válido para devolução
            if (!['APROVADA', 'TRANSPORTE', 'ENTREGUE'].includes(order.status)) {
                return res.status(400).json({ message: 'Pedido não está em status válido para devolução' });
            }
            // Criar devolução em transação
            const returnRequest = await database_1.sequelize.transaction(async (t) => {
                const newReturn = await Return_1.Return.create({
                    orderId,
                    clientId,
                    motivo,
                    observacoes: observacoes || null,
                    status: 'PENDENTE',
                }, { transaction: t });
                // Criar itens da devolução
                for (const item of items) {
                    // Tentar buscar por ID primeiro, depois por productId como fallback
                    let orderItem = await OrderItem_1.OrderItem.findByPk(item.orderItemId, { transaction: t });
                    // Se não encontrou por ID, tentar buscar por productId no pedido
                    if (!orderItem || orderItem.orderId !== orderId) {
                        const orderItems = await OrderItem_1.OrderItem.findAll({
                            where: {
                                orderId: orderId,
                                productId: item.productId
                            },
                            transaction: t
                        });
                        orderItem = orderItems.length > 0 ? orderItems[0] : null;
                    }
                    if (!orderItem || orderItem.orderId !== orderId) {
                        throw new Error(`Item ${item.orderItemId || item.productId} não encontrado ou não pertence ao pedido ${orderId}`);
                    }
                    if (item.quantidade > orderItem.quantidade) {
                        throw new Error(`Quantidade solicitada (${item.quantidade}) maior que a disponível (${orderItem.quantidade}) no item ${orderItem.id}`);
                    }
                    await ReturnItem_1.ReturnItem.create({
                        returnId: newReturn.id,
                        orderItemId: orderItem.id, // Usar o ID real do OrderItem encontrado
                        productId: item.productId || orderItem.productId,
                        quantidade: item.quantidade,
                        motivo: item.motivo || null,
                    }, { transaction: t });
                }
                return newReturn;
            });
            const returnWithItems = await Return_1.Return.findByPk(returnRequest.id);
            if (returnWithItems) {
                returnWithItems.items = await ReturnItem_1.ReturnItem.findAll({
                    where: { returnId: returnRequest.id }
                });
            }
            res.status(201).json(returnWithItems);
        }
        catch (error) {
            console.error('Erro ao criar devolução:', error);
            res.status(500).json({ message: error.message || 'Erro ao criar devolução', error });
        }
    },
    async updateStatus(req, res) {
        try {
            const { status, observacoes } = req.body;
            const returnRequest = await Return_1.Return.findByPk(req.params.id, {
                include: [
                    {
                        model: ReturnItem_1.ReturnItem,
                        as: 'items',
                    }
                ],
            });
            if (!returnRequest) {
                return res.status(404).json({ message: 'Devolução não encontrada' });
            }
            if (!status) {
                return res.status(400).json({ message: 'Status é obrigatório' });
            }
            // Validações de transição de status
            const validStatuses = ['PENDENTE', 'APROVADA', 'NEGADA', 'RECEBIDA', 'PROCESSANDO', 'CONCLUIDA', 'CANCELADA'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ message: 'Status inválido' });
            }
            returnRequest.status = status;
            // Se está marcando como recebida, atualizar receivedAt
            if (status === 'RECEBIDA' && !returnRequest.receivedAt) {
                returnRequest.receivedAt = new Date();
            }
            if (observacoes) {
                returnRequest.observacoes = (returnRequest.observacoes || '') + '\n' + observacoes;
            }
            await returnRequest.save();
            // NÃO devolver ao estoque aqui - será devolvido quando confirmar recebimento
            // O estoque só deve ser devolvido quando o produto realmente retornar
            res.json(returnRequest);
        }
        catch (error) {
            console.error('Erro ao atualizar status da devolução:', error);
            res.status(500).json({ message: 'Erro ao atualizar status da devolução', error });
        }
    },
    async confirmReceived(req, res) {
        try {
            const returnRequest = await Return_1.Return.findByPk(req.params.id, {
                include: [
                    {
                        model: ReturnItem_1.ReturnItem,
                        as: 'items',
                    }
                ],
            });
            if (!returnRequest) {
                return res.status(404).json({ message: 'Devolução não encontrada' });
            }
            if (returnRequest.status !== 'APROVADA') {
                return res.status(400).json({ message: 'Devolução precisa estar aprovada para confirmar recebimento' });
            }
            // Processar devolução em transação
            await database_1.sequelize.transaction(async (t) => {
                // 1. Devolver itens ao estoque
                for (const item of returnRequest.items) {
                    const product = await Product_1.Product.findByPk(item.productId, { transaction: t });
                    if (product) {
                        product.estoque = (product.estoque || 0) + item.quantidade;
                        await product.save({ transaction: t });
                    }
                }
                // 2. Marcar devolução como concluída
                returnRequest.status = 'CONCLUIDA';
                returnRequest.receivedAt = new Date();
                await returnRequest.save({ transaction: t });
                // 3. Cancelar o pedido (marcar como DEVOLVIDO - será exibido como CANCELADO para o user)
                const order = await Order_1.Order.findByPk(returnRequest.orderId, { transaction: t });
                if (order) {
                    order.status = 'DEVOLVIDO'; // Status interno para admin
                    await order.save({ transaction: t });
                }
            });
            // Buscar devolução atualizada
            const updatedReturn = await Return_1.Return.findByPk(returnRequest.id);
            if (updatedReturn) {
                updatedReturn.items = await ReturnItem_1.ReturnItem.findAll({
                    where: { returnId: returnRequest.id }
                });
            }
            res.json(updatedReturn);
        }
        catch (error) {
            console.error('Erro ao confirmar recebimento:', error);
            res.status(500).json({ message: 'Erro ao confirmar recebimento', error });
        }
    },
};
