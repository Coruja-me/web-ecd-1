import { Request, Response } from 'express';
import { OrderItem } from '../models/OrderItem';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { Op } from 'sequelize';
import { sequelize } from '../config/database';

/**
 * Controller para análise de vendas
 * RF0055 - Analisar histórico de vendas
 */
export const SalesAnalysisController = {
  /**
   * Comparar vendas de CDs por intervalo de datas
   * GET /api/analysis/products?startDate=2024-01-01&endDate=2024-12-31
   */
  async compareProductsByDateRange(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          message: 'Parâmetros startDate e endDate são obrigatórios (formato: YYYY-MM-DD)',
        });
      }

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      end.setHours(23, 59, 59, 999); // Fim do dia

      // Buscar vendas no período
      const orderItems = await OrderItem.findAll({
        where: {
          createdAt: {
            [Op.between]: [start, end],
          },
        },
        include: [
          {
            model: Order,
            as: 'order',
            where: {
              status: {
                [Op.notIn]: ['CANCELADO', 'REPROVADA'],
              },
            },
            required: true,
          },
          {
            model: Product,
            as: 'product',
            required: true,
          },
        ],
      });

      // Agrupar por produto
      const productSales: Record<number, {
        productId: number;
        titulo: string;
        artista: string;
        categoria: string;
        quantidadeVendida: number;
        valorTotal: number;
        quantidadePedidos: number;
      }> = {};

      orderItems.forEach((item: any) => {
        const productId = item.productId;
        const product = item.product;

        if (!productSales[productId]) {
          productSales[productId] = {
            productId,
            titulo: product?.titulo || item.titulo,
            artista: product?.artista || '',
            categoria: product?.categoria || '',
            quantidadeVendida: 0,
            valorTotal: 0,
            quantidadePedidos: 0,
          };
        }

        productSales[productId].quantidadeVendida += Number(item.quantidade);
        productSales[productId].valorTotal += Number(item.subtotal);
        productSales[productId].quantidadePedidos += 1;
      });

      // Converter para array e ordenar por valor total
      const result = Object.values(productSales).sort(
        (a, b) => b.valorTotal - a.valorTotal
      );

      res.json({
        period: {
          startDate: start.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0],
        },
        totalProducts: result.length,
        products: result,
      });
    } catch (error) {
      console.error('Erro ao analisar vendas de produtos:', error);
      res.status(500).json({ message: 'Erro ao analisar vendas de produtos', error });
    }
  },

  /**
   * Comparar vendas por categoria por intervalo de datas
   * GET /api/analysis/categories?startDate=2024-01-01&endDate=2024-12-31
   */
  async compareCategoriesByDateRange(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          message: 'Parâmetros startDate e endDate são obrigatórios (formato: YYYY-MM-DD)',
        });
      }

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      end.setHours(23, 59, 59, 999);

      // Buscar vendas no período
      const orderItems = await OrderItem.findAll({
        where: {
          createdAt: {
            [Op.between]: [start, end],
          },
        },
        include: [
          {
            model: Order,
            as: 'order',
            where: {
              status: {
                [Op.notIn]: ['CANCELADO', 'REPROVADA'],
              },
            },
            required: true,
          },
          {
            model: Product,
            as: 'product',
            required: true,
          },
        ],
      });

      // Agrupar por categoria
      const categorySales: Record<string, {
        categoria: string;
        quantidadeVendida: number;
        valorTotal: number;
        quantidadePedidos: number;
        quantidadeProdutos: number;
        produtos: string[];
      }> = {};

      orderItems.forEach((item: any) => {
        const categoria = item.product?.categoria || 'Sem categoria';

        if (!categorySales[categoria]) {
          categorySales[categoria] = {
            categoria,
            quantidadeVendida: 0,
            valorTotal: 0,
            quantidadePedidos: 0,
            quantidadeProdutos: 0,
            produtos: [],
          };
        }

        categorySales[categoria].quantidadeVendida += Number(item.quantidade);
        categorySales[categoria].valorTotal += Number(item.subtotal);
        categorySales[categoria].quantidadePedidos += 1;

        // Adicionar produto à lista (sem duplicatas)
        const productTitle = item.product?.titulo || item.titulo;
        if (!categorySales[categoria].produtos.includes(productTitle)) {
          categorySales[categoria].produtos.push(productTitle);
          categorySales[categoria].quantidadeProdutos += 1;
        }
      });

      // Converter para array e ordenar por valor total
      const result = Object.values(categorySales).sort(
        (a, b) => b.valorTotal - a.valorTotal
      );

      res.json({
        period: {
          startDate: start.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0],
        },
        totalCategories: result.length,
        categories: result,
      });
    } catch (error) {
      console.error('Erro ao analisar vendas por categoria:', error);
      res.status(500).json({ message: 'Erro ao analisar vendas por categoria', error });
    }
  },

  /**
   * Obter resumo geral de vendas
   * GET /api/analysis/summary?startDate=2024-01-01&endDate=2024-12-31
   */
  async getSalesSummary(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      let start: Date | undefined;
      let end: Date | undefined;

      if (startDate && endDate) {
        start = new Date(startDate as string);
        end = new Date(endDate as string);
        end.setHours(23, 59, 59, 999);
      }

      const whereClause: any = {};
      if (start && end) {
        whereClause.createdAt = {
          [Op.between]: [start, end],
        };
      }

      // Buscar pedidos válidos no período
      const orders = await Order.findAll({
        where: {
          status: {
            [Op.notIn]: ['CANCELADO', 'REPROVADA'],
          },
          ...whereClause,
        },
      });

      // Calcular totais
      const totalOrders = orders.length;
      const totalRevenue = orders.reduce(
        (sum, order) => sum + Number(order.total),
        0
      );
      const totalDiscount = orders.reduce(
        (sum, order) => sum + Number(order.desconto || 0),
        0
      );

      // Buscar itens vendidos
      const orderItems = await OrderItem.findAll({
        where: whereClause,
        include: [
          {
            model: Order,
            as: 'order',
            where: {
              status: {
                [Op.notIn]: ['CANCELADO', 'REPROVADA'],
              },
            },
            required: true,
          },
        ],
      });

      const totalItemsSold = orderItems.reduce(
        (sum, item) => sum + Number(item.quantidade),
        0
      );

      // Buscar produtos únicos vendidos
      const uniqueProducts = new Set(
        orderItems.map((item: any) => item.productId)
      );

      res.json({
        period: start && end
          ? {
              startDate: start.toISOString().split('T')[0],
              endDate: end.toISOString().split('T')[0],
            }
          : null,
        summary: {
          totalOrders,
          totalRevenue,
          totalDiscount,
          totalItemsSold,
          uniqueProductsSold: uniqueProducts.size,
          averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
        },
      });
    } catch (error) {
      console.error('Erro ao obter resumo de vendas:', error);
      res.status(500).json({ message: 'Erro ao obter resumo de vendas', error });
    }
  },
};

