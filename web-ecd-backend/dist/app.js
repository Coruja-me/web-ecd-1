"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const setup_routes_1 = __importDefault(require("./routes/setup.routes"));
const products_routes_1 = __importDefault(require("./routes/products.routes"));
const orders_routes_1 = __importDefault(require("./routes/orders.routes"));
const exchanges_routes_1 = __importDefault(require("./routes/exchanges.routes"));
const exchange_coupons_routes_1 = __importDefault(require("./routes/exchange-coupons.routes"));
const returns_routes_1 = __importDefault(require("./routes/returns.routes"));
const cart_routes_1 = __importDefault(require("./routes/cart.routes"));
const ClientController_1 = require("./controllers/ClientController");
const database_1 = require("./config/database");
const Order_1 = require("./models/Order");
const OrderItem_1 = require("./models/OrderItem");
const Exchange_1 = require("./models/Exchange");
const ExchangeItem_1 = require("./models/ExchangeItem");
const Return_1 = require("./models/Return");
const ReturnItem_1 = require("./models/ReturnItem");
// Configurar relacionamentos após imports
Order_1.Order.hasMany(OrderItem_1.OrderItem, {
    foreignKey: 'orderId',
    as: 'items',
});
OrderItem_1.OrderItem.belongsTo(Order_1.Order, {
    foreignKey: 'orderId',
    as: 'order',
});
// Relacionamentos para Exchange
Exchange_1.Exchange.belongsTo(Order_1.Order, {
    foreignKey: 'orderId',
    as: 'order',
});
Exchange_1.Exchange.hasMany(ExchangeItem_1.ExchangeItem, {
    foreignKey: 'exchangeId',
    as: 'items',
});
ExchangeItem_1.ExchangeItem.belongsTo(Exchange_1.Exchange, {
    foreignKey: 'exchangeId',
    as: 'exchange',
});
ExchangeItem_1.ExchangeItem.belongsTo(OrderItem_1.OrderItem, {
    foreignKey: 'orderItemId',
    as: 'orderItem',
});
// Relacionamentos para Return
Return_1.Return.belongsTo(Order_1.Order, {
    foreignKey: 'orderId',
    as: 'order',
});
Return_1.Return.hasMany(ReturnItem_1.ReturnItem, {
    foreignKey: 'returnId',
    as: 'items',
});
ReturnItem_1.ReturnItem.belongsTo(Return_1.Return, {
    foreignKey: 'returnId',
    as: 'return',
});
ReturnItem_1.ReturnItem.belongsTo(OrderItem_1.OrderItem, {
    foreignKey: 'orderItemId',
    as: 'orderItem',
});
const app = (0, express_1.default)();
app.use((0, cors_1.default)());
app.use(express_1.default.json());
// === Rotas principais ===
app.use("/api/auth", auth_routes_1.default);
app.use("/api/setup", setup_routes_1.default);
app.use("/api/products", products_routes_1.default);
app.use("/api/orders", orders_routes_1.default);
app.use("/api/exchanges", exchanges_routes_1.default);
app.use("/api/exchange-coupons", exchange_coupons_routes_1.default);
app.use("/api/returns", returns_routes_1.default);
app.use("/api/cart", cart_routes_1.default);
// === Teste rápido de API ===
app.get('/', (req, res) => {
    res.send('API funcionando 🚀');
});
// === CRUD de Clients ===
app.get('/api/clients', ClientController_1.ClientController.getAll);
app.get('/api/clients/:id', ClientController_1.ClientController.getById);
app.post('/api/clients', ClientController_1.ClientController.create);
app.put('/api/clients/:id', ClientController_1.ClientController.update);
app.delete('/api/clients/:id', ClientController_1.ClientController.delete);
// === Inicialização do servidor ===
const PORT = 3000;
// Iniciar servidor mesmo se houver erro de sincronização
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    // Tentar sincronizar em background (sem bloquear)
    database_1.sequelize
        .sync({ alter: false }) // false para não recriar índices existentes
        .then(() => {
        console.log('✅ Banco sincronizado com sucesso');
    })
        .catch((err) => {
        if (err.code === 'ER_TOO_MANY_KEYS') {
            console.warn('⚠️ Aviso: Limite de índices na tabela Users. Operação continua normalmente.');
        }
        else {
            console.error('❌ Erro ao sincronizar banco:', err.message);
        }
    });
});
exports.default = app;
