import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Client } from '../models/Client';
import { User } from '../models/User';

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
      const { email, senha, nome } = req.body;

      // Verifica se já existe cliente com este email
      const existingClient = await Client.findOne({ where: { email } });
      if (existingClient) {
        return res.status(400).json({ message: 'Já existe um cliente com este e-mail' });
      }

      // Verifica se já existe usuário com este email
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ message: 'Já existe um usuário com este e-mail' });
      }

      // Cria o cliente
      const client = await Client.create(req.body);

      // Se tem senha, cria o usuário CLIENT automaticamente
      if (senha) {
        const senhaHash = await bcrypt.hash(senha, 10);
        await User.create({
          nome,
          email,
          senha: senhaHash,
          role: 'CLIENT',
        });
        console.log(`✅ Usuário CLIENT criado automaticamente para ${email}`);
      }

      res.status(201).json(client);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Erro ao criar cliente', error });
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
