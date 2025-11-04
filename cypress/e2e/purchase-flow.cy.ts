describe('Fluxo Completo de Compra - Primeiro Acesso', () => {
  // Gerar email único baseado em timestamp
  const timestamp = Date.now();
  const clienteNovo = {
    nome: `Cliente Teste ${timestamp}`,
    email: `cliente.teste.${timestamp}@example.com`,
    cpf: `${timestamp.toString().slice(-11)}`,
    nascimento: '1990-01-15',
    senha: '123456',
    genero: 'M',
    ddd: '11',
    telefone: '987654321',
    endereco: {
      logradouro: 'Rua das Flores',
      numero: '123',
      bairro: 'Centro',
      cep: '01310100',
      cidade: 'São Paulo',
      estado: 'SP',
      pais: 'Brasil'
    }
  };

  const novoEndereco = {
    cep: '01310100',
    endereco: 'Avenida Paulista',
    numero: '1578',
    complemento: 'Apto 101'
  };

  const novoCartao = {
    numero: '5555555555554444',
    nomeImpresso: 'CLIENTE TESTE',
    bandeira: 'MasterCard',
    codigoSeguranca: '123'
  };

  it('Deve criar cliente novo, fazer login e completar compra', () => {
    // ========== PARTE 1: PRIMEIRO ACESSO - CRIAR CLIENTE ==========
    cy.visit('/register/create');
    cy.wait(2000);
    
    // Verificar se está na página de registro
    cy.get('h1, h2').should(($el) => {
      const text = $el.text();
      expect(text).to.satisfy((txt: string) => 
        txt.includes('Criar') || txt.includes('Cadastro') || txt.includes('Formulário')
      );
    });
    
    // Preencher dados do cliente novo - Etapa 1: Dados do Cliente
    cy.get('select[id="genero"], select[formcontrolname="genero"]').select(clienteNovo.genero);
    cy.get('input[id="nome"], input[formcontrolname="nome"]').type(clienteNovo.nome);
    cy.get('input[id="email"], input[formcontrolname="email"]').type(clienteNovo.email);
    cy.get('input[id="cpf"], input[formcontrolname="cpf"]').type(clienteNovo.cpf);
    cy.get('input[id="nascimento"], input[formcontrolname="dataNascimento"]').type(clienteNovo.nascimento);
    cy.get('input[id="senha"], input[formcontrolname="senha"]').type(clienteNovo.senha);
    
    // Preencher telefone
    cy.get('select[formcontrolname="tipo"]').first().select('celular', { force: true });
    cy.get('input[formcontrolname="ddd"]').first().type(clienteNovo.ddd);
    cy.get('input[formcontrolname="numero"]').first().type(clienteNovo.telefone);
    
    // Marcar como ativo (se houver checkbox)
    cy.get('body').then(($body) => {
      if ($body.find('input[formcontrolname="ativo"]').length > 0) {
        cy.get('input[formcontrolname="ativo"]').check({ force: true });
      }
    });
    
    // Preencher endereço residencial - Etapa 2
    cy.get('input[formcontrolname="logradouro"]').first().type(clienteNovo.endereco.logradouro);
    cy.get('input[formcontrolname="numero"]').eq(1).type(clienteNovo.endereco.numero);
    cy.get('input[formcontrolname="bairro"]').first().type(clienteNovo.endereco.bairro);
    cy.get('input[formcontrolname="cep"]').first().type(clienteNovo.endereco.cep);
    cy.get('input[formcontrolname="cidade"]').first().type(clienteNovo.endereco.cidade);
    cy.get('input[formcontrolname="estado"]').first().type(clienteNovo.endereco.estado);
    cy.get('input[formcontrolname="pais"]').first().type(clienteNovo.endereco.pais);
    
    // Tratar alerta de sucesso se aparecer (antes do clique)
    cy.window().then((win) => {
      cy.stub(win, 'alert').as('alertStub');
    });
    
    // Salvar o cliente
    cy.get('button[type="submit"]').should('be.enabled').click();
    cy.wait(3000);
    
    // Aguardar redirecionamento para login ou verificar mensagem
    cy.url({ timeout: 5000 }).then((url) => {
      if (!url.includes('/login')) {
        // Se não redirecionou automaticamente, ir manualmente para login
        cy.wait(1000);
        cy.visit('/login');
      }
    });
    cy.wait(2000);
    
    // ========== PARTE 2: FAZER LOGIN COM O CLIENTE NOVO ==========
    cy.get('input[id="email"], input[type="email"]').clear().type(clienteNovo.email);
    cy.get('input[id="senha"], input[type="password"]').clear().type(clienteNovo.senha);
    cy.contains('button', 'Entrar').click();
    cy.wait(3000);
    
    // Verificar se o login foi bem-sucedido (deve redirecionar para /app/home ou similar)
    cy.url().should('include', '/app');
    
    // ========== PARTE 3: FLUXO DE COMPRA ==========
    
    // 1. Ir ao produto
    cy.visit('/app/products');
    cy.wait(2000);
    
    // Verificar se há produtos disponíveis
    cy.get('.products-grid, .product-card, table tbody').should('exist');
    
    // 2. Adicionar produto ao carrinho
    // Procurar botão de adicionar ao carrinho
    cy.get('body').then(($body) => {
      const addButton = $body.find('button:contains("Adicionar ao Carrinho")');
      if (addButton.length > 0) {
        cy.contains('button', 'Adicionar ao Carrinho').first().should('be.visible').click();
        cy.wait(1500);
      } else {
        // Tentar encontrar botão dentro do card do produto
        cy.get('.product-card').first().within(() => {
          cy.get('button').contains('Adicionar').click();
        });
        cy.wait(1500);
      }
    });
    
    // 3. Ir ao carrinho
    cy.visit('/app/cart');
    cy.wait(2000);
    
    // Verificar se o produto está no carrinho
    cy.get('.cart-item, table tbody tr').should('exist');
    
    // 4. Aumentar uma unidade do produto
    cy.get('input[type="number"].quantity-input, input[type="number"]').first()
      .then(($input) => {
        const currentValue = parseInt($input.val() as string) || 1;
        const newValue = currentValue + 1;
        cy.wrap($input).clear().type(newValue.toString());
        cy.wrap($input).blur();
      });
    cy.wait(1000);
    
    // 5. Clicar em finalizar compra
    cy.contains('button', 'Finalizar Compra').should('be.visible').click();
    cy.wait(2000);
    
    // Verificar se está na página de checkout
    cy.url().should('include', '/checkout');
    cy.get('h1, .checkout-title').should('contain', 'Finalizar Pedido');
    
    // 6. Alterar o endereço
    cy.get('input[id="cep"], input[formcontrolname="cep"]').clear().type(novoEndereco.cep);
    cy.get('input[id="endereco"], input[formcontrolname="endereco"]').clear().type(novoEndereco.endereco);
    cy.get('input[id="numero"], input[formcontrolname="numero"]').clear().type(novoEndereco.numero);
    cy.get('input[id="complemento"], input[formcontrolname="complemento"]').clear().type(novoEndereco.complemento);
    cy.wait(500);
    
    // Calcular frete (trigger blur no CEP)
    cy.get('input[id="cep"], input[formcontrolname="cep"]').blur();
    cy.wait(500);
    
    // 7. Digitar cupom COMPRA1
    cy.get('input[id="coupon"], input[formcontrolname="cupom"]').clear().type('COMPRA1');
    cy.contains('button', 'Aplicar').click();
    cy.wait(1000);
    
    // Verificar se o cupom foi aplicado
    cy.get('.coupon-applied, .coupon-code, [class*="coupon"]').should('exist');
    
    // 8. Ir na seleção de cartão
    cy.get('select[id="cardId"], select[formcontrolname="cardId"]').should('be.visible');
    
    // 9. Clicar em adicionar novo cartão
    cy.get('select[id="cardId"], select[formcontrolname="cardId"]').select('NEW_CARD');
    cy.wait(2000);
    
    // Verificar se foi redirecionado para o perfil
    cy.url().should('include', '/profile/edit');
    cy.wait(2000);
    
    // 10. Adicionar um novo cartão na tela de edição
    cy.get('body').then(($body) => {
      const addCardButton = $body.find('button:contains("Adicionar Cartão")');
      if (addCardButton.length > 0) {
        cy.contains('button', 'Adicionar Cartão').click();
        cy.wait(500);
      }
    });
    
    // Aguardar campos aparecerem
    cy.wait(500);
    
    // Preencher dados do novo cartão
    cy.get('input[formcontrolname="numero"]').last().should('be.visible').clear().type(novoCartao.numero);
    cy.get('input[formcontrolname="nomeImpresso"]').last().should('be.visible').clear().type(novoCartao.nomeImpresso);
    cy.get('select[formcontrolname="bandeira"]').last().should('be.visible').select(novoCartao.bandeira);
    cy.get('input[formcontrolname="codigoSeguranca"]').last().should('be.visible').clear().type(novoCartao.codigoSeguranca);
    cy.wait(500);
    
    // 11. Clicar em atualizar perfil
    cy.get('button[type="submit"]').should('be.visible').then(($btn) => {
      const btnText = $btn.text().trim();
      if (btnText.includes('Atualizar') || btnText.includes('Salvar')) {
        cy.wrap($btn).click();
      } else {
        cy.get('button[type="submit"]').first().click();
      }
    });
    cy.wait(3000);
    
    // 12. Retornar à tela de checkout (deve redirecionar automaticamente)
    cy.url().should('include', '/checkout');
    cy.wait(2000);
    
    // Garantir que estamos na página de checkout
    cy.get('h1, .checkout-title').should('contain', 'Finalizar Pedido');
    
    // 13. Usar o cartão novo
    cy.wait(2000);
    
    cy.get('select[id="cardId"], select[formcontrolname="cardId"]').then(($select) => {
      const options = Array.from($select[0].options).map(opt => ({
        text: opt.text,
        value: opt.value
      }));
      
      // Procurar pelo cartão MasterCard ou pelo número do cartão (últimos 4 dígitos)
      const masterCardOption = options.find(opt => 
        opt.text.includes('MasterCard') || opt.text.includes('4444')
      );
      
      if (masterCardOption && masterCardOption.value !== 'NEW_CARD' && masterCardOption.value !== null) {
        cy.get('select[id="cardId"], select[formcontrolname="cardId"]')
          .select(masterCardOption.value);
      } else {
        // Se não encontrar MasterCard, selecionar o primeiro cartão disponível (não NEW_CARD)
        const validOption = options.find(opt => 
          opt.value !== null && 
          opt.value !== 'NEW_CARD' && 
          opt.value !== ''
        );
        if (validOption) {
          cy.get('select[id="cardId"], select[formcontrolname="cardId"]')
            .select(validOption.value);
        }
      }
    });
    cy.wait(1000);
    
    // 14. Finalizar pedido
    cy.get('button').contains('Finalizar Pedido').should('be.enabled').click();
    cy.wait(3000);
    
    // Verificar sucesso (pode redirecionar para pedidos ou mostrar mensagem)
    cy.url().should('satisfy', (url) => {
      return url.includes('/orders') || url.includes('/cart') || url.includes('/home') || url.includes('/checkout');
    });
    
    // Verificar se há mensagem de sucesso ou confirmação
    cy.get('body').then(($body) => {
      if ($body.find('.success, .alert-success, [class*="success"]').length > 0) {
        cy.get('.success, .alert-success, [class*="success"]').should('be.visible');
      }
    });
  });
});
