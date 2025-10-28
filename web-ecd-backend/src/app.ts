import express from 'express';
import cors from 'cors';
import authRoutes from "./routes/auth.routes";
import setupRoutes from "./routes/setup.routes";
import { ClientController } from './controllers/ClientController';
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
app.get('/api/clients', ClientController.getAll);
app.get('/api/clients/:id', ClientController.getById);
app.post('/api/clients', ClientController.create);
app.put('/api/clients/:id', ClientController.update);
app.delete('/api/clients/:id', ClientController.delete);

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
