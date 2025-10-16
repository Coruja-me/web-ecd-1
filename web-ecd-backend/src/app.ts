import express from 'express';
import cors from 'cors';
import authRoutes from "./routes/auth.routes";
import setupRoutes from "./routes/setup.routes";
import { sequelize } from './config/database';
import { Client } from './models/Client';
import { User } from './models/User'; // 👈 importante importar para que o Sequelize crie a tabela

const app = express();

app.use(cors());
app.use(express.json());

// === Rotas principais ===
app.use("/api/auth", authRoutes);
app.use("/api/setup", setupRoutes);

// === Teste rápido de API ===
app.get('/', (req, res) => {
  res.send('API funcionando 🚀');
});

// === CRUD de Clients ===
app.get('/api/clients', async (req, res) => {
  try {
    const clients = await Client.findAll();
    res.json(clients);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao buscar clientes' });
  }
});

app.post('/api/clients', async (req, res) => {
  try {
    const client = await Client.create(req.body);
    res.json(client);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao criar cliente' });
  }
});

app.put('/api/clients/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Client.update(req.body, { where: { id } });
    res.json({ message: 'Cliente atualizado com sucesso' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao atualizar cliente' });
  }
});

app.delete('/api/clients/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await Client.destroy({ where: { id } });
    res.json({ message: 'Cliente excluído com sucesso' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erro ao excluir cliente' });
  }
});

// === Inicialização do servidor ===
const PORT = 3000;

sequelize
  .sync({ alter: true }) // 👈 força o Sequelize a ajustar colunas (createdAt, updatedAt, etc)
  .then(() => {
    console.log('✅ Banco sincronizado com sucesso');
    app.listen(PORT, () => {
      console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Erro ao conectar no banco:', err);
  });

export default app;
