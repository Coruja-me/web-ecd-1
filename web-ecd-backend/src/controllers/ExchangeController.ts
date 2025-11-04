import { Request, Response } from 'express';
import { sequelize } from '../config/database';
import { Exchange } from '../models/Exchange';
import { ExchangeItem } from '../models/ExchangeItem';
import { Order } from '../models/Order';
import { OrderItem } from '../models/OrderItem';
import { Product } from '../models/Product';

export const ExchangeController = {
  async getAll(req: Request, res: Response) {
    try {
      const { clientId, status } = req.query;
      const where: any = {};
      
      if (clientId) {
        where.clientId = clientId;
      }
      if (status) {
        where.status = status;
      }

      const exchanges = await Exchange.findAll({
        where,
        order: [['createdAt', 'DESC']],
      });

      // Carregar itens e pedidos manualmente
      for (const exchange of exchanges) {
        (exchange as any).items = await ExchangeItem.findAll({
          where: { exchangeId: exchange.id }
        });
        (exchange as any).order = await Order.findByPk(exchange.orderId, {
          attributes: ['id', 'total', 'status', 'paymentStatus']
        });
      }

      res.json(exchanges);
    } catch (error) {
      console.error('Erro ao buscar trocas:', error);
      res.status(500).json({ message: 'Erro ao buscar trocas', error });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const exchange = await Exchange.findByPk(req.params.id);
      
      if (exchange) {
        (exchange as any).items = await ExchangeItem.findAll({
          where: { exchangeId: exchange.id }
        });
        (exchange as any).order = await Order.findByPk(exchange.orderId);
      }

      if (!exchange) {
        return res.status(404).json({ message: 'Troca não encontrada' });
      }

      res.json(exchange);
    } catch (error) {
      console.error('Erro ao buscar troca:', error);
      res.status(500).json({ message: 'Erro ao buscar troca', error });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { orderId, clientId, motivo, observacoes, items } = req.body;

      if (!orderId || !clientId || !motivo || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Dados da troca inválidos' });
      }

      // Verificar se o pedido existe e pertence ao cliente
      const order = await Order.findByPk(orderId);
      if (!order) {
        return res.status(404).json({ message: 'Pedido não encontrado' });
      }

      if (order.clientId !== Number(clientId)) {
        return res.status(403).json({ message: 'Pedido não pertence ao cliente' });
      }

      // Verificar se o pedido está em status válido para troca
      if (!['APROVADA', 'TRANSPORTE', 'ENTREGUE'].includes(order.status)) {
        return res.status(400).json({ message: 'Pedido não está em status válido para troca' });
      }

      // Criar troca em transação
      const exchange = await sequelize.transaction(async (t) => {
        const newExchange = await Exchange.create(
          {
            orderId,
            clientId,
            motivo,
            observacoes: observacoes || null,
            status: 'PENDENTE',
          },
          { transaction: t }
        );

        // Criar itens da troca
        for (const item of items) {
          // Tentar buscar por ID primeiro, depois por productId como fallback
          let orderItem = await OrderItem.findByPk(item.orderItemId, { transaction: t });
          
          // Se não encontrou por ID, tentar buscar por productId no pedido
          if (!orderItem || orderItem.orderId !== orderId) {
            const orderItems = await OrderItem.findAll({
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

          await ExchangeItem.create(
            {
              exchangeId: newExchange.id,
              orderItemId: orderItem.id, // Usar o ID real do OrderItem encontrado
              productId: item.productId || orderItem.productId,
              quantidade: item.quantidade,
              motivo: item.motivo || null,
            },
            { transaction: t }
          );
        }

        return newExchange;
      });

      const exchangeWithItems = await Exchange.findByPk(exchange.id);
      if (exchangeWithItems) {
        (exchangeWithItems as any).items = await ExchangeItem.findAll({
          where: { exchangeId: exchange.id }
        });
      }

      res.status(201).json(exchangeWithItems);
    } catch (error: any) {
      console.error('Erro ao criar troca:', error);
      res.status(500).json({ message: error.message || 'Erro ao criar troca', error });
    }
  },

  async updateStatus(req: Request, res: Response) {
    try {
      const { status, observacoes, couponCode } = req.body;
      const exchange = await Exchange.findByPk(req.params.id, {
        include: [
          {
            model: ExchangeItem,
            as: 'items',
          }
        ],
      });
      
      if (!exchange) {
        return res.status(404).json({ message: 'Troca não encontrada' });
      }

      if (!status) {
        return res.status(400).json({ message: 'Status é obrigatório' });
      }

      // Validações de transição de status
      const validStatuses = ['PENDENTE', 'APROVADA', 'NEGADA', 'PROCESSANDO', 'CONCLUIDA', 'CANCELADA'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Status inválido' });
      }

      // Se está aprovando, gerar cupom se não existir
      if (status === 'APROVADA' && !exchange.couponGenerated) {
        const order = await Order.findByPk(exchange.orderId);
        if (order) {
          // Calcular valor do cupom baseado nos itens trocados
          const totalValue = exchange.items.reduce((sum, item) => {
            // Buscar valor do item original
            return sum; // Simplificado - calcularia valor real dos itens
          }, 0);

          // Gerar código do cupom
          const generatedCoupon = couponCode || `TROCA${exchange.id}${Date.now().toString().slice(-6)}`;
          exchange.couponGenerated = generatedCoupon;
        }
      }

      exchange.status = status;
      if (observacoes) {
        exchange.observacoes = (exchange.observacoes || '') + '\n' + observacoes;
      }

      await exchange.save();

      // Se foi aprovada, atualizar estoque (aumentar produtos retornados)
      if (status === 'APROVADA') {
        await sequelize.transaction(async (t) => {
          for (const item of exchange.items) {
            const product = await Product.findByPk(item.productId, { transaction: t });
            if (product) {
              product.estoque = (product.estoque || 0) + item.quantidade;
              await product.save({ transaction: t });
            }
          }
        });
      }

      res.json(exchange);
    } catch (error) {
      console.error('Erro ao atualizar status da troca:', error);
      res.status(500).json({ message: 'Erro ao atualizar status da troca', error });
    }
  },
};

