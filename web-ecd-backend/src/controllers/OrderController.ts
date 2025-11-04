import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { Order } from '../models/Order';
import { OrderItem } from '../models/OrderItem';
import { Product } from '../models/Product';

export const OrderController = {
  async getAll(req: Request, res: Response) {
    try {
      const { clientId } = req.query;
      const where: any = {
        // Excluir pedidos cancelados (que foram "excluídos" pelo admin)
        status: { [Op.ne]: 'CANCELADO' }
      };
      
      // Se for cliente, filtrar apenas seus pedidos
      if (clientId) {
        where.clientId = clientId;
      }

      const orders = await Order.findAll({
        where,
        order: [['createdAt', 'DESC']],
        include: [
          {
            model: OrderItem,
            as: 'items',
            attributes: ['id', 'productId', 'titulo', 'quantidade', 'valorUnitario', 'subtotal'],
          },
        ],
      });

      res.json(orders);
    } catch (error) {
      console.error('Erro ao buscar pedidos:', error);
      res.status(500).json({ message: 'Erro ao buscar pedidos', error });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const order = await Order.findByPk(req.params.id, {
        include: [
          {
            model: OrderItem,
            as: 'items',
            attributes: ['id', 'productId', 'titulo', 'quantidade', 'valorUnitario', 'subtotal'],
          },
        ],
      });

      if (!order) {
        return res.status(404).json({ message: 'Pedido não encontrado' });
      }

      res.json(order);
    } catch (error) {
      console.error('Erro ao buscar pedido:', error);
      res.status(500).json({ message: 'Erro ao buscar pedido', error });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { clientId, items, total, desconto, cupom, paymentStatus } = req.body;

      if (!clientId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Dados do pedido inválidos' });
      }

      // Verificar estoque e criar pedido em transação
      const order = await sequelize.transaction(async (t) => {
        // Verificar estoque de cada item
        for (const item of items) {
          const product = await Product.findByPk(item.productId || item.cdId, { transaction: t });
          if (!product) {
            throw new Error(`Produto ${item.productId || item.cdId} não encontrado`);
          }
          if (product.estoque < item.quantidade) {
            throw new Error(`Estoque insuficiente para ${product.titulo}`);
          }
        }

        // Criar pedido
        const newOrder = await Order.create(
          {
            clientId,
            total,
            desconto: desconto || 0,
            cupom: cupom || null,
            status: 'EM ABERTO',
            paymentStatus: paymentStatus || 'PENDENTE',
          },
          { transaction: t }
        );

        // Criar itens e baixar estoque
        for (const item of items) {
          await OrderItem.create(
            {
              orderId: newOrder.id,
              productId: item.productId || item.cdId,
              titulo: item.titulo,
              quantidade: item.quantidade,
              valorUnitario: item.valorUnitario,
              subtotal: item.subtotal || item.valorUnitario * item.quantidade,
            },
            { transaction: t }
          );

          // Baixar estoque
          const product = await Product.findByPk(item.productId || item.cdId, { transaction: t });
          if (product) {
            product.estoque = Math.max(0, product.estoque - item.quantidade);
            await product.save({ transaction: t });
          }
        }

        return newOrder;
      });

      // Buscar pedido completo com itens
      const orderWithItems = await Order.findByPk(order.id, {
        include: [
          {
            model: OrderItem,
            as: 'items',
          },
        ],
      });

      res.status(201).json(orderWithItems);
    } catch (error: any) {
      console.error('Erro ao criar pedido:', error);
      res.status(500).json({ message: error.message || 'Erro ao criar pedido', error });
    }
  },

  async updateStatus(req: Request, res: Response) {
    try {
      const { status, paymentStatus } = req.body;
      const order = await Order.findByPk(req.params.id);
      
      if (!order) {
        return res.status(404).json({ message: 'Pedido não encontrado' });
      }

      if (status) order.status = status;
      if (paymentStatus) order.paymentStatus = paymentStatus;

      await order.save();
      res.json(order);
    } catch (error) {
      console.error('Erro ao atualizar status do pedido:', error);
      res.status(500).json({ message: 'Erro ao atualizar status do pedido', error });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const order = await Order.findByPk(req.params.id);
      
      if (!order) {
        return res.status(404).json({ message: 'Pedido não encontrado' });
      }

      // Soft delete - marca como cancelado para que não apareça na lista
      await order.update({ 
        status: 'CANCELADO',
        paymentStatus: order.paymentStatus === 'APROVADO' ? 'ESTORNADO' : order.paymentStatus
      });
      
      res.json({ message: 'Pedido excluído com sucesso' });
    } catch (error) {
      console.error('Erro ao excluir pedido:', error);
      res.status(500).json({ message: 'Erro ao excluir pedido', error });
    }
  },
};

