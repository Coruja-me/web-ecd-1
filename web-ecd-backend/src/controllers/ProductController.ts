import { Request, Response } from 'express';
import { Product } from '../models/Product';

export const ProductController = {
  async getAll(req: Request, res: Response) {
    try {
      const products = await Product.findAll({ where: { ativo: true } });
      res.json(products);
    } catch (error) {
      console.error('Erro ao buscar produtos:', error);
      res.status(500).json({ message: 'Erro ao buscar produtos', error });
    }
  },

  async getAllAdmin(req: Request, res: Response) {
    try {
      const products = await Product.findAll();
      res.json(products);
    } catch (error) {
      console.error('Erro ao buscar produtos:', error);
      res.status(500).json({ message: 'Erro ao buscar produtos', error });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const product = await Product.findByPk(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Produto não encontrado' });
      }
      res.json(product);
    } catch (error) {
      console.error('Erro ao buscar produto:', error);
      res.status(500).json({ message: 'Erro ao buscar produto', error });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const productData: any = { ...req.body };
      
      // Se codigoCatalogo não foi fornecido, gerar automaticamente
      if (!productData.codigoCatalogo) {
        const count = await Product.count();
        productData.codigoCatalogo = `CD-${Date.now()}-${count + 1}`;
      }
      
      const product = await Product.create(productData);
      res.status(201).json(product);
    } catch (error: any) {
      console.error('Erro ao criar produto:', error);
      const errorMessage = error.errors?.[0]?.message || error.message || 'Erro ao criar produto';
      res.status(500).json({ message: errorMessage, error });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const product = await Product.findByPk(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Produto não encontrado' });
      }
      const updateData: any = { ...req.body };
      
      // Se está ativando o produto, registrar motivo de ativação
      if (updateData.ativo === true && product.ativo === false) {
        updateData.motivoAtivacao = updateData.motivoAtivacao || null;
      }
      
      // Se está inativando o produto, registrar motivo de inativação
      if (updateData.ativo === false && product.ativo === true) {
        updateData.motivoInativacao = updateData.motivoInativacao || null;
      }
      
      await product.update(updateData);
      res.json(product);
    } catch (error) {
      console.error('Erro ao atualizar produto:', error);
      res.status(500).json({ message: 'Erro ao atualizar produto', error });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const product = await Product.findByPk(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Produto não encontrado' });
      }
      const { motivoInativacao } = req.body;
      // Soft delete - apenas marca como inativo
      await product.update({ ativo: false, motivoInativacao: motivoInativacao || null });
      res.json({ message: 'Produto excluído com sucesso' });
    } catch (error) {
      console.error('Erro ao excluir produto:', error);
      res.status(500).json({ message: 'Erro ao excluir produto', error });
    }
  },

  async updateStock(req: Request, res: Response) {
    try {
      const { quantidade, operation } = req.body; // operation: 'increase' | 'decrease'
      const product = await Product.findByPk(req.params.id);
      if (!product) {
        return res.status(404).json({ message: 'Produto não encontrado' });
      }

      const currentStock = Number(product.estoque);
      const qty = Number(quantidade);
      
      if (operation === 'decrease') {
        product.estoque = Math.max(0, currentStock - qty);
        
        // Inativar automaticamente se estoque chegou a 0
        if (product.estoque === 0 && product.ativo) {
          product.ativo = false;
          product.motivoInativacao = 'FORA DE MERCADO - Estoque zerado automaticamente';
        }
      } else if (operation === 'increase') {
        product.estoque = currentStock + qty;
      }

      await product.save();
      res.json(product);
    } catch (error) {
      console.error('Erro ao atualizar estoque:', error);
      res.status(500).json({ message: 'Erro ao atualizar estoque', error });
    }
  },
};

