import { Request, Response } from 'express';
import { sequelize } from '../config/database';
import { Return } from '../models/Return';
import { ReturnItem } from '../models/ReturnItem';
import { Order } from '../models/Order';
import { OrderItem } from '../models/OrderItem';
import { Product } from '../models/Product';

export const ReturnController = {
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

      const returns = await Return.findAll({
        where,
        order: [['createdAt', 'DESC']],
      });

      // Carregar itens e pedidos manualmente
      for (const returnRequest of returns) {
        (returnRequest as any).items = await ReturnItem.findAll({
          where: { returnId: returnRequest.id }
        });
        (returnRequest as any).order = await Order.findByPk(returnRequest.orderId, {
          attributes: ['id', 'total', 'status', 'paymentStatus']
        });
      }

      res.json(returns);
    } catch (error) {
      console.error('Erro ao buscar devoluções:', error);
      res.status(500).json({ message: 'Erro ao buscar devoluções', error });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const returnRequest = await Return.findByPk(req.params.id);
      
      if (returnRequest) {
        (returnRequest as any).items = await ReturnItem.findAll({
          where: { returnId: returnRequest.id }
        });
        (returnRequest as any).order = await Order.findByPk(returnRequest.orderId);
      }

      if (!returnRequest) {
        return res.status(404).json({ message: 'Devolução não encontrada' });
      }

      res.json(returnRequest);
    } catch (error) {
      console.error('Erro ao buscar devolução:', error);
      res.status(500).json({ message: 'Erro ao buscar devolução', error });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { orderId, clientId, motivo, observacoes, items } = req.body;

      if (!orderId || !clientId || !motivo || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Dados da devolução inválidos' });
      }

      // Verificar se o pedido existe e pertence ao cliente
      const order = await Order.findByPk(orderId);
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
      const returnRequest = await sequelize.transaction(async (t) => {
        const newReturn = await Return.create(
          {
            orderId,
            clientId,
            motivo,
            observacoes: observacoes || null,
            status: 'PENDENTE',
          },
          { transaction: t }
        );

        // Criar itens da devolução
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

          await ReturnItem.create(
            {
              returnId: newReturn.id,
              orderItemId: orderItem.id, // Usar o ID real do OrderItem encontrado
              productId: item.productId || orderItem.productId,
              quantidade: item.quantidade,
              motivo: item.motivo || null,
            },
            { transaction: t }
          );
        }

        return newReturn;
      });

      const returnWithItems = await Return.findByPk(returnRequest.id);
      if (returnWithItems) {
        (returnWithItems as any).items = await ReturnItem.findAll({
          where: { returnId: returnRequest.id }
        });
      }

      res.status(201).json(returnWithItems);
    } catch (error: any) {
      console.error('Erro ao criar devolução:', error);
      res.status(500).json({ message: error.message || 'Erro ao criar devolução', error });
    }
  },

  async updateStatus(req: Request, res: Response) {
    try {
      const { status, observacoes } = req.body;
      const returnRequest = await Return.findByPk(req.params.id, {
        include: [
          {
            model: ReturnItem,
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

      // Se foi aprovada e recebida, atualizar estoque e estornar pagamento se necessário
      if (status === 'RECEBIDA' || (status === 'CONCLUIDA' && returnRequest.receivedAt)) {
        await sequelize.transaction(async (t) => {
          for (const item of returnRequest.items) {
            const product = await Product.findByPk(item.productId, { transaction: t });
            if (product) {
              product.estoque = (product.estoque || 0) + item.quantidade;
              await product.save({ transaction: t });
            }
          }

          // Se concluída, pode atualizar status de pagamento do pedido
          if (status === 'CONCLUIDA') {
            const order = await Order.findByPk(returnRequest.orderId, { transaction: t });
            if (order && order.paymentStatus === 'APROVADO') {
              // Poderia estornar parcialmente, mas por simplicidade mantemos
              // A lógica completa seria calcular valor estornado
            }
          }
        });
      }

      res.json(returnRequest);
    } catch (error) {
      console.error('Erro ao atualizar status da devolução:', error);
      res.status(500).json({ message: 'Erro ao atualizar status da devolução', error });
    }
  },

  async confirmReceived(req: Request, res: Response) {
    try {
      const returnRequest = await Return.findByPk(req.params.id, {
        include: [
          {
            model: ReturnItem,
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

      returnRequest.status = 'RECEBIDA';
      returnRequest.receivedAt = new Date();

      await returnRequest.save();

      // Atualizar estoque
      await sequelize.transaction(async (t) => {
        for (const item of returnRequest.items) {
          const product = await Product.findByPk(item.productId, { transaction: t });
          if (product) {
            product.estoque = (product.estoque || 0) + item.quantidade;
            await product.save({ transaction: t });
          }
        }
      });

      res.json(returnRequest);
    } catch (error) {
      console.error('Erro ao confirmar recebimento:', error);
      res.status(500).json({ message: 'Erro ao confirmar recebimento', error });
    }
  },
};

