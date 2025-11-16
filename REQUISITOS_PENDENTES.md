# Requisitos Pendentes - E-commerce de CDs
**Data de Atualização:** 2025-01-XX

---

## ✅ Requisitos Implementados Recentemente (Removidos da Lista)

1. ✅ **RN0015** - Motivo de inativação
2. ✅ **RN0017** - Motivo de ativação
3. ✅ **RNF0021** - Código único de CD (codigoCatalogo com unique)
4. ✅ **RNF0031** - Senha forte (validação no frontend)
5. ✅ **RN0025** - Bandeiras permitidas (validação no frontend)
6. ✅ **RF0028** - Alteração apenas de senha (endpoint específico)
7. ✅ **RF0013 (Parcial)** - Inativar CD automaticamente quando estoque chega a 0
8. ✅ **Retorno de estoque** - Quando pedido é recusado/cancelado

---

## ❌ Requisitos NÃO ATENDIDOS (11)

### Funcionais (4)

#### 1. RF0013 - Inativar CD automaticamente (COMPLETO)
**Status:** PARCIALMENTE IMPLEMENTADO
- ✅ **Já implementado:** Inativa quando estoque chega a 0
- ❌ **Pendente:** Inativar por falta de vendas abaixo do parâmetro
- **Prioridade:** 🔴 Alta
- **Descrição:** Implementar job/tarefa agendada que verifica periodicamente CDs sem vendas abaixo de um parâmetro configurável

#### 2. RF0055 - Analisar histórico de vendas
**Status:** NÃO IMPLEMENTADO
- **Prioridade:** 🔴 Alta
- **Descrição:** Criar módulo de análise com:
  - Comparar CDs por intervalo de datas
  - Comparar categorias por intervalo de datas
  - Gerar relatórios e gráficos

### Não Funcionais (3)

#### 3. RNF0013 - Cadastro de domínios
**Status:** NÃO IMPLEMENTADO
- **Prioridade:** 🟡 Média
- **Descrição:** Criar script SQL ou migration para popular tabelas de domínio (categorias, gêneros, etc.)

#### 4. RNF0043 - Gráfico de linhas
**Status:** NÃO IMPLEMENTADO
- **Prioridade:** 🟡 Média
- **Descrição:** Implementar visualização de dados com gráficos de linhas (depende de RF0055)

#### 5. RNF0044 - Recomendação com IA Generativa
**Status:** NÃO IMPLEMENTADO
- **Prioridade:** 🟢 Baixa (Complexo)
- **Descrição:** Implementar:
  - IA para recomendar CDs baseado em histórico
  - Chatbot inteligente para busca e dúvidas
  - Modelo treinado continuamente

### Regras de Negócio (4)

#### 6. RN0014 - Validar margem de lucro
**Status:** NÃO IMPLEMENTADO
- **Prioridade:** 🔴 Alta
- **Descrição:** Adicionar validação de margem mínima de lucro ao criar/atualizar produto
- **Fórmula sugerida:** `(valorVenda - valorCusto) / valorCusto >= margemMinima`

#### 7. RN0016 - Motivo para inativação automática (COMPLETO)
**Status:** PARCIALMENTE IMPLEMENTADO
- ✅ **Já implementado:** Motivo quando estoque chega a 0
- ❌ **Pendente:** Motivo específico para inativação por falta de vendas
- **Prioridade:** 🟡 Média
- **Descrição:** Implementar junto com RF0013 (inativação por falta de vendas)

#### 8. RN0027 - Ranking do cliente
**Status:** NÃO IMPLEMENTADO
- **Prioridade:** 🟡 Média
- **Descrição:** Implementar sistema de ranking baseado em:
  - Quantidade de compras
  - Valor total gasto
  - Frequência de compras

---

## ⚠️ Requisitos PARCIALMENTE ATENDIDOS (16)

### Funcionais (8)

#### 1. RF0015 - Consulta de CDs
**Status:** PARCIALMENTE ATENDIDO
- ✅ Existe `ProductController.getAll()` e `getAllAdmin()`
- ❌ **Pendente:** Filtros avançados por múltiplos campos combinados
- **Prioridade:** 🟡 Média
- **Recomendação:** Implementar endpoint com query parameters para:
  - Filtrar por título, artista, categoria, ano, faixa de preço, etc.
  - Ordenação por múltiplos campos
  - Paginação

#### 2. RF0024 - Consulta de clientes
**Status:** PARCIALMENTE ATENDIDO
- ✅ Existe `ClientService.pesquisar()` no frontend
- ❌ **Pendente:** Busca mais abrangente (todos os campos)
- **Prioridade:** 🟡 Média
- **Recomendação:** Implementar busca no backend por:
  - Nome, email, CPF, telefone, endereço, etc.

#### 3. RF0025 - Consulta de transações
**Status:** PARCIALMENTE ATENDIDO
- ✅ Existe `OrderController.getAll()` que filtra por `clientId`
- ❌ **Pendente:** Endpoint específico para transações do cliente
- **Prioridade:** 🟢 Baixa
- **Recomendação:** Criar endpoint `/api/clients/:id/transactions` ou melhorar documentação

#### 4. RF0028 - Alteração apenas de senha
**Status:** ✅ IMPLEMENTADO (Backend)
- ✅ Endpoint `PUT /api/clients/:id/password` criado
- ⚠️ **Verificar:** Integração no frontend (se necessário)
- **Prioridade:** 🟢 Baixa

#### 5. RF0052 - Calcular valor de venda do CD
**Status:** PARCIALMENTE ATENDIDO
- ✅ Campo `valorVenda` existe no modelo
- ❌ **Pendente:** Lógica automática de cálculo baseada em margem de lucro
- **Prioridade:** 🟡 Média
- **Recomendação:** Implementar cálculo automático considerando `valorCusto` e margem configurável

### Não Funcionais (2)

#### 6. RNF0011 - Tempo de resposta ≤ 1 segundo
**Status:** PARCIALMENTE ATENDIDO
- ❌ **Pendente:** Testes de performance documentados
- **Prioridade:** 🟡 Média
- **Recomendação:**
  - Implementar testes de carga
  - Otimizar queries com índices no banco
  - Adicionar cache para consultas frequentes

#### 7. RNF0012 - Log de transação
**Status:** PARCIALMENTE ATENDIDO
- ✅ Modelos possuem `createdAt` e `updatedAt`
- ❌ **Pendente:** Log detalhado de alterações (dados antes/depois, usuário)
- **Prioridade:** 🟡 Média
- **Recomendação:**
  - Implementar tabela de auditoria
  - Usar hooks do Sequelize para registrar mudanças
  - Registrar: usuário, timestamp, dados antes/depois

### Regras de Negócio (6)

#### 8. RN0011 - Dados obrigatórios
**Status:** PARCIALMENTE ATENDIDO
- ✅ Campos presentes: artista, ano, titulo, estoque, valorCusto, valorVenda
- ❌ **Pendente:** Sincronizar campos entre frontend e backend
- **Campos faltando no backend:**
  - genero
  - gravadora
  - edicao
  - numero_faixas
  - descricao
  - dimensoes
  - grupo_precificacao
  - codigo_barras
- **Prioridade:** 🔴 Alta
- **Recomendação:** Criar migration para adicionar campos faltantes

#### 9. RN0012 - Associação com categorias
**Status:** PARCIALMENTE ATENDIDO
- ✅ Campo `categoria` existe mas é STRING (não array)
- ❌ **Pendente:** Suporte a múltiplas categorias
- **Prioridade:** 🔴 Alta
- **Recomendação:**
  - Criar tabela de relacionamento Product-Category
  - Ou usar JSON array no campo categoria
  - Atualizar frontend para suportar múltiplas categorias

#### 10. RN0013 - Definir valor de venda
**Status:** PARCIALMENTE ATENDIDO
- ✅ Campo existe
- ❌ **Pendente:** Cálculo automático baseado em margem de lucro
- **Prioridade:** 🟡 Média
- **Recomendação:** Implementar junto com RF0052

#### 11. RN0028 - Validar retorno da operadora
**Status:** PARCIALMENTE ATENDIDO
- ✅ `PaymentService.processPayment()` existe
- ❌ **Pendente:** Integração com gateway de pagamento real
- **Prioridade:** 🟢 Baixa
- **Recomendação:** Integrar com gateway real (ex: Stripe, PagSeguro, Mercado Pago)

#### 12. RN0044 - Bloqueio temporário de CDs
**Status:** PARCIALMENTE ATENDIDO
- ✅ Estoque é validado
- ❌ **Pendente:** Sistema de reserva temporária de estoque
- **Prioridade:** 🟢 Baixa
- **Recomendação:** Implementar sistema de reserva com timeout (ex: 15 minutos)

#### 13. RNF0045 - Retirar item do carrinho ao desbloquear
**Status:** PARCIALMENTE ATENDIDO
- ❌ **Pendente:** Implementar junto com RN0044
- **Prioridade:** 🟢 Baixa

#### 14. RNF0046 - Notificação de autorização de troca
**Status:** PARCIALMENTE ATENDIDO
- ✅ Status é atualizado
- ❌ **Pendente:** Sistema de notificações (email/push)
- **Prioridade:** 🟢 Baixa
- **Recomendação:** Implementar notificações por email quando troca é aprovada/negada

#### 15. RN0051 - Validar dados de entrada no estoque
**Status:** PARCIALMENTE ATENDIDO
- ✅ `updateStock()` valida quantidade
- ❌ **Pendente:** Validações mais robustas
- **Prioridade:** 🟢 Baixa
- **Recomendação:** Validar:
  - Quantidade é positiva
  - Produto existe
  - Usuário tem permissão
  - Dados não são nulos

#### 16. RN005x - Definir valor para itens com custos diferentes
**Status:** PARCIALMENTE ATENDIDO
- ✅ Campo `valorCusto` existe
- ❌ **Pendente:** Sistema para gerenciar lotes com custos diferentes
- **Prioridade:** 🟢 Baixa
- **Recomendação:** Implementar sistema de lotes ou FIFO/LIFO

---

## 📊 Resumo por Prioridade

### 🔴 Alta Prioridade (7 requisitos)
1. RF0013 - Inativar CD automaticamente (completo - falta parte de vendas)
2. RN0011 - Sincronizar campos obrigatórios
3. RN0012 - Associação múltipla com categorias
4. RN0014 - Validar margem de lucro
5. RF0055 - Módulo de análise de vendas
6. RN0027 - Ranking do cliente
7. RN0016 - Motivo para inativação automática (completo - falta parte de vendas)

### 🟡 Média Prioridade (8 requisitos)
1. RF0015 - Consulta avançada de CDs
2. RF0024 - Consulta avançada de clientes
3. RF0052 - Calcular valor de venda automaticamente
4. RNF0011 - Tempo de resposta ≤ 1 segundo
5. RNF0012 - Log detalhado de transações
6. RN0013 - Cálculo automático de valor de venda
7. RNF0013 - Cadastro de domínios
8. RNF0043 - Gráfico de linhas

### 🟢 Baixa Prioridade (12 requisitos)
1. RF0025 - Consulta de transações
2. RF0028 - Alteração apenas de senha (verificar frontend)
3. RN0028 - Validar retorno da operadora
4. RN0044 - Bloqueio temporário de CDs
5. RNF0045 - Retirar item do carrinho ao desbloquear
6. RNF0046 - Notificação de autorização de troca
7. RN0051 - Validar dados de entrada no estoque
8. RN005x - Definir valor para itens com custos diferentes
9. RNF0044 - Recomendação com IA Generativa

---

## 📝 Observações

### Requisitos Implementados Recentemente
Os seguintes requisitos foram implementados e removidos da lista de pendentes:
- ✅ RN0015 - Motivo de inativação
- ✅ RN0017 - Motivo de ativação
- ✅ RNF0021 - Código único de CD
- ✅ RNF0031 - Senha forte
- ✅ RN0025 - Bandeiras permitidas
- ✅ RF0028 - Alteração apenas de senha (backend)
- ✅ RF0013 (Parcial) - Inativar CD quando estoque chega a 0
- ✅ Retorno de estoque quando pedido é recusado/cancelado

### Próximos Passos Recomendados
1. **Priorizar:** Sincronizar campos entre frontend e backend (RN0011)
2. **Priorizar:** Implementar múltiplas categorias (RN0012)
3. **Priorizar:** Validar margem de lucro (RN0014)
4. **Médio prazo:** Módulo de análise de vendas (RF0055)
5. **Médio prazo:** Inativação automática por falta de vendas (RF0013 completo)

---

**Total de Requisitos Pendentes:** 27 (11 não atendidos + 16 parcialmente atendidos)

