import express from 'express';
import cors from 'cors';
import authRoutes from "./routes/auth.routes";
import setupRoutes from "./routes/setup.routes";
import productsRoutes from "./routes/products.routes";
import ordersRoutes from "./routes/orders.routes";
import exchangesRoutes from "./routes/exchanges.routes";
import exchangeCouponsRoutes from "./routes/exchange-coupons.routes";
import returnsRoutes from "./routes/returns.routes";
import cartRoutes from "./routes/cart.routes";
import analysisRoutes from "./routes/analysis.routes";
import { ClientController } from './controllers/ClientController';
import { sequelize } from './config/database';
import { User } from './models/User'; // 👈 importante importar para que o Sequelize crie a tabela
import { Product } from './models/Product';
import { Order } from './models/Order';
import { OrderItem } from './models/OrderItem';
import { Exchange } from './models/Exchange';
import { ExchangeItem } from './models/ExchangeItem';
import { ExchangeCoupon } from './models/ExchangeCoupon';
import { Return } from './models/Return';
import { ReturnItem } from './models/ReturnItem';
import { CartItem } from './models/CartItem';

// Configurar relacionamentos após imports
Order.hasMany(OrderItem, {
  foreignKey: 'orderId',
  as: 'items',
});

OrderItem.belongsTo(Order, {
  foreignKey: 'orderId',
  as: 'order',
});

OrderItem.belongsTo(Product, {
  foreignKey: 'productId',
  as: 'product',
});

// Relacionamentos para Exchange
Exchange.belongsTo(Order, {
  foreignKey: 'orderId',
  as: 'order',
});

Exchange.hasMany(ExchangeItem, {
  foreignKey: 'exchangeId',
  as: 'items',
});

ExchangeItem.belongsTo(Exchange, {
  foreignKey: 'exchangeId',
  as: 'exchange',
});

ExchangeItem.belongsTo(OrderItem, {
  foreignKey: 'orderItemId',
  as: 'orderItem',
});

// Relacionamentos para Return
Return.belongsTo(Order, {
  foreignKey: 'orderId',
  as: 'order',
});

Return.hasMany(ReturnItem, {
  foreignKey: 'returnId',
  as: 'items',
});

ReturnItem.belongsTo(Return, {
  foreignKey: 'returnId',
  as: 'return',
});

ReturnItem.belongsTo(OrderItem, {
  foreignKey: 'orderItemId',
  as: 'orderItem',
});

const app = express();

app.use(cors());
app.use(express.json());

// === Rotas principais ===
app.use("/api/auth", authRoutes);
app.use("/api/setup", setupRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/exchanges", exchangesRoutes);
app.use("/api/exchange-coupons", exchangeCouponsRoutes);
app.use("/api/returns", returnsRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/analysis", analysisRoutes);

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

// Iniciar servidor mesmo se houver erro de sincronização
app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
  
  // Tentar sincronizar em background (sem bloquear)
  sequelize
    .sync({ alter: false }) // false para não recriar índices existentes
    .then(() => {
      console.log('✅ Banco sincronizado com sucesso');
      
      // Iniciar job de inativação automática de produtos
      const { ProductAutoInactivationJob } = require('./jobs/productAutoInactivationJob');
      ProductAutoInactivationJob.start();
    })
    .catch((err) => {
      if (err.code === 'ER_TOO_MANY_KEYS') {
        console.warn('⚠️ Aviso: Limite de índices na tabela Users. Operação continua normalmente.');
      } else {
        console.error('❌ Erro ao sincronizar banco:', err.message);
      }
    });
});

export default app;
