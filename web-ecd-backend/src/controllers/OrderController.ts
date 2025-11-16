import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { sequelize } from '../config/database';
import { Order } from '../models/Order';
import { OrderItem } from '../models/OrderItem';
import { Product } from '../models/Product';
import { ExchangeCoupon } from '../models/ExchangeCoupon';

export const OrderController = {
  async getAll(req: Request, res: Response) {
    try {
      const { clientId } = req.query;
      const where: any = {};
      
      if (clientId) {
        where.clientId = clientId;
        where.status = { [Op.ne]: 'CANCELADO' };
      } else {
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

      const orderData = order.toJSON();
      console.log('OrderController.getById - order:', JSON.stringify(orderData, null, 2));
      console.log('OrderController.getById - items:', orderData.items);

      res.json(orderData);
    } catch (error) {
      console.error('Erro ao buscar pedido:', error);
      res.status(500).json({ message: 'Erro ao buscar pedido', error });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { clientId, items, desconto, cupom, paymentStatus } = req.body;
      let total = req.body.total || 0;

      if (!clientId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: 'Dados do pedido inválidos' });
      }

      const order = await sequelize.transaction(async (t) => {
        for (const item of items) {
          const productId = item.productId || item.cdId;
          const product = await Product.findByPk(productId, { transaction: t });
          
          if (!product) {
            throw new Error(`Produto ${productId} não encontrado`);
          }
          
          if (!product.ativo) {
            throw new Error(`Produto ${product.titulo} está inativo`);
          }
          
          const estoqueDisponivel = Number(product.estoque) || 0;
          const quantidadeSolicitada = Number(item.quantidade) || 0;
          
          console.log(`[OrderController] Verificando estoque - Produto: ${product.titulo}, Estoque: ${estoqueDisponivel}, Solicitado: ${quantidadeSolicitada}`);
          
          if (estoqueDisponivel < quantidadeSolicitada) {
            throw new Error(`Estoque insuficiente para ${product.titulo}. Disponível: ${estoqueDisponivel}, Solicitado: ${quantidadeSolicitada}`);
          }
        }

        let exchangeCoupon = null;
        if (cupom) {
          if (cupom.toUpperCase().startsWith('TROCA')) {
            exchangeCoupon = await ExchangeCoupon.findOne({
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
            
            exchangeCoupon.used = true;
            await exchangeCoupon.save({ transaction: t });
          }
        }

        let descontoFinal = desconto || 0;
        if (exchangeCoupon && exchangeCoupon.value) {
          const couponValue = Number(exchangeCoupon.value);
          descontoFinal = Math.min(couponValue, total);
          total = total - descontoFinal;
        }

        const newOrder = await Order.create(
          {
            clientId,
            total: total,
            desconto: descontoFinal,
            cupom: cupom || null,
            status: 'EM PROCESSAMENTO',
            paymentStatus: paymentStatus || 'PENDENTE',
          },
          { transaction: t }
        );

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

          const product = await Product.findByPk(item.productId || item.cdId, { transaction: t });
          if (product) {
            const estoqueAtual = Number(product.estoque) || 0;
            const quantidade = Number(item.quantidade) || 0;
            product.estoque = Math.max(0, estoqueAtual - quantidade);
            
            if (product.estoque === 0 && product.ativo) {
              product.ativo = false;
              product.motivoInativacao = 'FORA DE MERCADO - Estoque zerado automaticamente';
            }
            
            await product.save({ transaction: t });
          }
        }

        return newOrder;
      });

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

      const previousStatus = order.status;
      const finalStatuses = ['ENTREGUE', 'DEVOLVIDO'];
      const shouldReturnStock = (status === 'REPROVADA' || status === 'CANCELADO') && 
                                !finalStatuses.includes(previousStatus);

      if (status) order.status = status;
      if (paymentStatus) order.paymentStatus = paymentStatus;

      await order.save();

      if (shouldReturnStock && order.items && order.items.length > 0) {
        for (const item of order.items) {
          try {
            const product = await Product.findByPk(item.productId);
            if (product) {
              product.estoque = Number(product.estoque) + Number(item.quantidade);
              
              if (!product.ativo && product.estoque > 0) {
                product.ativo = true;
                product.motivoAtivacao = 'Reativação automática - Estoque retornado do pedido recusado/cancelado';
              }
              
              await product.save();
              console.log(`Estoque retornado: Produto ${product.id} (+${item.quantidade})`);
            }
          } catch (itemError) {
            console.error(`Erro ao retornar estoque do item ${item.id}:`, itemError);
          }
        }
      }

      const orderWithItems = await Order.findByPk(order.id, {
        include: [
          {
            model: OrderItem,
            as: 'items',
            attributes: ['id', 'productId', 'titulo', 'quantidade', 'valorUnitario', 'subtotal'],
          },
        ],
      });

      res.json(orderWithItems);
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

