import { Request, Response } from 'express';
import { Client } from '../models/Client';

export const ClientController = {
  async getAll(req: Request, res: Response) {
    try {
      const clients = await Client.findAll();
      res.json(clients);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao buscar clientes' });
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const client = await Client.findByPk(id);

      if (!client) {
        return res.status(404).json({ message: 'Cliente não encontrado' });
      }

      res.json(client);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao buscar cliente' });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const client = await Client.create(req.body);
      res.status(201).json(client);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao criar cliente' });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const [updated] = await Client.update(req.body, { where: { id } });

      if (!updated) {
        return res.status(404).json({ message: 'Cliente não encontrado' });
      }

      res.json({ message: 'Cliente atualizado com sucesso' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao atualizar cliente' });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const deleted = await Client.destroy({ where: { id } });

      if (!deleted) {
        return res.status(404).json({ message: 'Cliente não encontrado' });
      }

      res.json({ message: 'Cliente excluído com sucesso' });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao excluir cliente' });
    }
  },
};
