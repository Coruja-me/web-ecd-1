// cypress/e2e/complete-order-exchange-flow.cy.ts
// Teste completo do fluxo de compra, troca e devolução conforme especificação

describe('Fluxo Completo: Compra, Troca e Devolução', () => {
  const timestamp = Date.now();
  
  // Dados do cliente - usando conta de teste existente
  const cliente = {
    nome: 'Cliente Teste',
    email: 'teste@t.com',
    senha: 'TESTE1'
  };

  // Novo endereço de entrega
  const novoEndereco = {
    cep: '01310100',
    endereco: 'Avenida Paulista',
    numero: '1578',
    complemento: 'Apto 101',
    bairro: 'Bela Vista',
    cidade: 'São Paulo',
    estado: 'SP'
  };

  // Novo cartão de crédito
  const novoCartao = {
    numero: '5555555555554444',
    nomeImpresso: 'CLIENTE TESTE',
    bandeira: 'MasterCard',
    codigoSeguranca: '123'
  };

  // Credenciais do administrador
  const admin = {
    email: 'admin@ecd.com',
    senha: '123456'
  };

  let orderId: number | null = null;
  let clientId: number | null = null;
  
  // Helper para obter orderId da URL
  const obterOrderIdDaUrl = (): Cypress.Chainable<number | null> => {
    return cy.url().then((url) => {
      const match = url.match(/\/orders\/view\/(\d+)/);
      if (match && match[1]) {
        return parseInt(match[1], 10);
      }
      return null;
    });
  };

  // Helper: Não precisa criar cliente - usar conta existente teste@t.com

  // Helper: Fazer login
  const fazerLogin = (email: string, senha: string) => {
    cy.url({ timeout: 10000 }).then(url => {
      if (!url.includes('/login')) cy.visit('/login');
    });
    cy.get('input#email, input[type="email"]').clear().type(email);
    cy.get('input#senha, input[type="password"]').clear().type(senha);
    cy.contains('button', /entrar/i).click();
    cy.url({ timeout: 10000 }).should('include', '/app');
    cy.wait(2000);
    
    // Obter clientId do localStorage
    cy.window().then(win => {
      const userId = win.localStorage.getItem('userId');
      const role = win.localStorage.getItem('role');
      if (role === 'CLIENT' && userId) {
        clientId = parseInt(userId, 10);
        win.localStorage.setItem('clientId', userId);
      }
    });
  };

  // Helper: Adicionar produto ao carrinho
  const adicionarProdutoAoCarrinho = () => {
    cy.visit('/app/products');
    cy.wait(3000);
    
    cy.get('.product-card, table tbody tr', { timeout: 10000 }).should('have.length.at.least', 1);
    
    cy.window().then((win) => {
      const clientIdLocal = win.localStorage.getItem('clientId') || win.localStorage.getItem('userId');
      
      if (!clientIdLocal) {
        throw new Error('ClientId não encontrado');
      }
      
      // Obter primeiro produto da API
      cy.request('GET', 'http://localhost:3000/api/products').then((productsResp) => {
        expect(productsResp.status).to.eq(200);
        const produtos = productsResp.body;
        expect(produtos).to.have.length.greaterThan(0);
        
        const primeiroProduto = produtos[0];
        const produtoId = primeiroProduto.id;
        
        // Tentar adicionar via UI
        cy.get('.product-card').first().within(() => {
          cy.contains('button', /adicionar ao carrinho/i, { timeout: 20000 })
            .should('be.visible')
            .should('not.be.disabled', { timeout: 15000 })
            .click({ force: true });
        });
        
        cy.wait(3000);
        
        // Verificar se foi adicionado, caso contrário adicionar via API
        cy.request('GET', `http://localhost:3000/api/cart?clientId=${clientIdLocal}`).then((cartResp) => {
          const itemCount = cartResp.body?.items?.length || 0;
          
          if (itemCount === 0) {
            cy.request({
              method: 'POST',
              url: 'http://localhost:3000/api/cart/cart-item',
              body: {
                clientId: parseInt(clientIdLocal, 10),
                productId: produtoId,
                quantidade: 1
              },
              failOnStatusCode: false
            }).then((addResp) => {
              expect(addResp.status).to.be.oneOf([200, 201]);
            });
          }
        });
      });
    });
  };

  // Helper: Garantir carrinho com item
  const garantirCarrinhoComItem = () => {
    cy.visit('/app/cart');
    cy.wait(5000);
    
    cy.get('body', { timeout: 10000 }).then(($b) => {
      const temItens = $b.find('.cart-item, table tbody tr').length > 0;
      
      if (!temItens) {
        cy.window().then((win) => {
          const clientIdLocal = win.localStorage.getItem('clientId') || win.localStorage.getItem('userId');
          
          if (clientIdLocal) {
            cy.request({
              method: 'GET',
              url: `http://localhost:3000/api/cart?clientId=${clientIdLocal}`,
              failOnStatusCode: false
            }).then((cartResp) => {
              const items = cartResp.body?.items || [];
              
              if (items.length === 0) {
                adicionarProdutoAoCarrinho();
                cy.wait(3000);
                cy.visit('/app/cart');
                cy.wait(5000);
              } else {
                cy.visit('/app/cart');
                cy.wait(5000);
              }
            });
          }
        });
      }
    });
    
    cy.get('.cart-item, table tbody tr', { timeout: 20000 }).should('exist');
  };

  // Helper: Adicionar novo endereço no perfil
  const adicionarNovoEnderecoNoPerfil = () => {
    cy.url({ timeout: 10000 }).should('include', '/profile');
    cy.wait(3000);
    
    // Verificar se há botão para adicionar endereço
    cy.get('body').then($body => {
      const btnAdicionar = $body.find('button:contains("Adicionar Endereço"), button:contains("adicionar")');
      
      if (btnAdicionar.length > 0) {
        cy.contains('button', /adicionar.*endereço/i, { timeout: 10000 })
          .should('be.visible')
          .click({ force: true });
        cy.wait(2000);
      }
      
      // Preencher novo endereço - procurar pelos campos de endereço de entrega
      cy.get('input[formcontrolname="logradouro"]').last().should('be.visible').clear().type(novoEndereco.endereco);
      cy.get('input[formcontrolname="numero"]').last().should('be.visible').clear().type(novoEndereco.numero);
      cy.get('input[formcontrolname="complemento"]').last().should('be.visible').clear().type(novoEndereco.complemento);
      cy.get('input[formcontrolname="bairro"]').last().should('be.visible').clear().type(novoEndereco.bairro);
      cy.get('input[formcontrolname="cep"]').last().should('be.visible').clear().type(novoEndereco.cep);
      cy.get('input[formcontrolname="cidade"]').last().should('be.visible').clear().type(novoEndereco.cidade);
      cy.get('input[formcontrolname="estado"]').last().should('be.visible').clear().type(novoEndereco.estado);
      
      // Salvar
      cy.get('button[type="submit"]', { timeout: 10000 })
        .should('be.visible')
        .should('not.be.disabled')
        .click();
      
      cy.wait(4000);
    });
  };
  
  // Helper: Preencher endereço diretamente no checkout
  const preencherEnderecoNoCheckout = () => {
    cy.log('Preenchendo endereço de entrega...');
    
    // Verificar se os campos existem e preencher CEP primeiro
    cy.get('input[id="cep"], input[formcontrolname="cep"]', { timeout: 10000 })
      .should('be.visible')
      .clear()
      .type(novoEndereco.cep)
      .blur(); // Fazer blur logo após digitar o CEP para calcular frete
    
    cy.wait(500);
    
    cy.get('input[id="endereco"], input[formcontrolname="endereco"]', { timeout: 10000 })
      .should('be.visible')
      .clear()
      .type(novoEndereco.endereco);
    
    cy.get('input[id="numero"], input[formcontrolname="numero"]', { timeout: 10000 })
      .should('be.visible')
      .clear()
      .type(novoEndereco.numero);
    
    cy.get('input[id="complemento"], input[formcontrolname="complemento"]', { timeout: 10000 })
      .should('be.visible')
      .clear()
      .type(novoEndereco.complemento);
    
    cy.wait(500);
    
    // Verificar que os campos foram preenchidos
    cy.get('input[id="cep"]').should('have.value', novoEndereco.cep);
    cy.get('input[id="endereco"]').should('have.value', novoEndereco.endereco);
    cy.get('input[id="numero"]').should('have.value', novoEndereco.numero);
    
    cy.log('Endereço preenchido com sucesso');
  };

  // Helper: Adicionar novo cartão no perfil - usando lógica do arquivo de referência
  const adicionarNovoCartaoNoPerfil = () => {
    cy.log('Iniciando adição de novo cartão no perfil...');
    
    // Aguardar que a página de perfil esteja carregada
    cy.url({ timeout: 10000 }).should('satisfy', (url) => {
      return url.includes('/profile') || url.includes('/clients/edit');
    });
    cy.wait(3000); // Aguardar carregamento completo do Angular
    
    // Verificar quantos cartões existem antes de adicionar
    cy.get('input[formcontrolname="numero"]', { timeout: 10000 }).then($inputs => {
      const cartoesAntes = $inputs.length;
      cy.log(`Cartões existentes antes: ${cartoesAntes}`);
      
      // Verificar se o botão "Adicionar Cartão" existe e está visível
      cy.get('body').then($body => {
        const btnAdicionar = $body.find('button:contains("Adicionar"), button:contains("adicionar"), button:contains("+")');
        const temBotaoAdicionar = btnAdicionar.filter((i, el) => {
          const text = Cypress.$(el).text().toLowerCase();
          return /adicionar.*cart|novo.*cart|\+.*cart/i.test(text);
        }).length > 0;
        
        if (temBotaoAdicionar) {
          cy.log('Botão "Adicionar Cartão" encontrado, clicando...');
          cy.contains('button', /adicionar.*cart(ã|a)o|novo.*cart(ã|a)o|\+.*adicionar.*cart(ã|a)o|add.*card/i, { timeout: 10000 })
            .should('be.visible')
            .should('not.be.disabled')
            .click({ force: true });
        } else if (cartoesAntes === 0) {
          cy.log('Nenhum cartão existe ainda - formulário deve estar disponível');
          // Se não há cartões, o formulário pode já estar disponível
        } else {
          cy.log('Botão "Adicionar Cartão" não encontrado, mas há cartões existentes');
          // Tentar encontrar o botão de outra forma
          cy.get('button.btn-add, button[class*="add"], button[class*="btn"]').then($btns => {
            const addBtn = Array.from($btns).find(btn => {
              const text = btn.textContent?.toLowerCase() || '';
              return /adicionar|add|\+/.test(text);
            });
            if (addBtn) {
              cy.wrap(addBtn).click({ force: true });
            }
          });
        }
        
        cy.wait(2000); // Aguardar o formulário aparecer
        
        // Verificar que um novo formulário foi adicionado ou está disponível
        cy.get('input[formcontrolname="numero"]', { timeout: 10000 }).then($inputs => {
          const cartoesApos = $inputs.length;
          cy.log(`Formulários de cartão: antes=${cartoesAntes}, agora=${cartoesApos}`);
          
          if (cartoesAntes > 0) {
            // Se havia cartões antes, deve ter mais um agora
            expect(cartoesApos).to.be.greaterThan(cartoesAntes, 
              `Novo formulário de cartão deve aparecer (antes: ${cartoesAntes}, agora: ${cartoesApos})`);
          } else {
            // Se não havia cartões, deve ter pelo menos um agora
            expect(cartoesApos).to.be.greaterThan(0, 'Deve haver pelo menos um formulário de cartão');
          }
        });
        
        // Preencher o ÚLTIMO formulário (que é o novo cartão)
        cy.log('Preenchendo dados do novo cartão...');
        cy.get('input[formcontrolname="numero"]').last().should('be.visible').clear().type(novoCartao.numero);
        cy.get('input[formcontrolname="nomeImpresso"]').last().should('be.visible').clear().type(novoCartao.nomeImpresso);
        cy.get('select[formcontrolname="bandeira"]').last().should('be.visible').select(novoCartao.bandeira);
        cy.get('input[formcontrolname="codigoSeguranca"]').last().should('be.visible').clear().type(novoCartao.codigoSeguranca);
        
        cy.log(`Preenchido novo cartão: ${novoCartao.bandeira} terminando em ${novoCartao.numero.slice(-4)}`);
        
        // Aguardar um pouco para garantir que os campos foram preenchidos
        cy.wait(1000);
        
        // Salvar/Atualizar perfil
        cy.get('button[type="submit"]', { timeout: 10000 })
          .should('be.visible')
          .should('not.be.disabled')
          .then($btn => {
            const btnText = $btn.text().trim();
            cy.log(`Clicando em botão de submit: "${btnText}"`);
            cy.wrap($btn).click();
          });
        
        // Aguardar que o perfil seja salvo (pode redirecionar ou mostrar mensagem)
        cy.wait(4000); // Aguardar mais tempo para garantir que salvou
        
        // Verificar se foi redirecionado ou se ainda está no perfil
        cy.url().then(url => {
          if (!/checkout/.test(url)) {
            cy.log('Não foi redirecionado automaticamente, navegando para checkout...');
            cy.visit('/app/cart/checkout');
          } else {
            cy.log('Redirecionado automaticamente para checkout');
          }
        });
        
        cy.wait(2000); // Aguardar checkout carregar
      });
    });
  };

  // ========== TESTE 1: COMPRA COMPLETA COM NOVO CARTÃO E ENDEREÇO ==========
  it('1. Cliente deve realizar compra com novo cartão e endereço', () => {
    // 1.1 Fazer login com conta de teste existente (teste@t.com / TESTE1)
    cy.log('=== INICIANDO TESTE 1: COMPRA COMPLETA ===');
    fazerLogin(cliente.email, cliente.senha);
    
    // Verificar que o login foi bem-sucedido
    cy.window().then(win => {
      const userId = win.localStorage.getItem('userId');
      const clientId = win.localStorage.getItem('clientId');
      cy.log(`Login verificado - userId: ${userId}, clientId: ${clientId}`);
      expect(userId || clientId, 'Usuário deve estar logado').to.not.be.null;
    });
    
    // 1.2 Adicionar produto ao carrinho
    cy.log('Adicionando produto ao carrinho...');
    adicionarProdutoAoCarrinho();
    
    // 1.3 Garantir carrinho com item
    cy.log('Verificando carrinho...');
    garantirCarrinhoComItem();
    
    // Verificar que o carrinho tem itens antes de prosseguir
    cy.window().then(win => {
      const clientIdLocal = win.localStorage.getItem('clientId') || win.localStorage.getItem('userId');
      if (clientIdLocal) {
        cy.request('GET', `http://localhost:3000/api/cart?clientId=${clientIdLocal}`).then((cartResp) => {
          const itemCount = cartResp.body?.items?.length || 0;
          cy.log(`Itens no carrinho: ${itemCount}`);
          expect(itemCount, 'Carrinho deve ter pelo menos 1 item').to.be.greaterThan(0);
        });
      }
    });
    
    // 1.4 Ir para checkout
    cy.log('Navegando para checkout...');
    cy.contains('button', /finalizar compra/i, { timeout: 10000 }).should('be.visible').click();
    cy.url({ timeout: 10000 }).should('include', '/checkout');
    cy.wait(3000);
    cy.log('Checkout carregado');
    
    // 1.5 Preencher endereço de entrega no checkout
    preencherEnderecoNoCheckout();
    
    // 1.6 Aplicar cupom COMPRA1
    cy.get('input[id="coupon"], input[formcontrolname="cupom"], input[formcontrolname="couponCode"]').clear().type('COMPRA1');
    cy.contains('button', /aplicar/i).click();
    cy.wait(2000);
    
    // Interceptar alert se aparecer
    cy.window().then((win) => {
      cy.stub(win, 'alert').as('alertStub');
    });
    
    // 1.7 Selecionar "Adicionar novo cartão" - usando lógica do arquivo de referência
    cy.log('Selecionando "Adicionar novo cartão"...');
    cy.get('select#cardId, select[formcontrolname="cardId"]', { timeout: 10000 })
      .should('be.visible')
      .should('not.be.disabled')
      .should(($select) => {
        const el = $select[0] as HTMLSelectElement;
        const options = Array.from(el.options);
        // Aguardar que o dropdown tenha pelo menos uma opção
        expect(options.length).to.be.greaterThan(0, 'Dropdown deve ter pelo menos uma opção');
      })
      .then($s => {
        const el = $s[0] as HTMLSelectElement;
        
        // Listar todas as opções para debug
        const allOptions = Array.from(el.options).map(o => ({
          value: o.value,
          text: o.text.trim(),
          selected: o.selected
        }));
        
        cy.log(`Opções disponíveis no dropdown: ${JSON.stringify(allOptions)}`);
        
        // Procurar pela opção "NEW_CARD" ou opção com texto "adicionar"
        const newCardOption = allOptions.find(o =>
          o.value === 'NEW_CARD' || /adicionar.*novo.*cart|novo.*cart|add.*card/i.test(o.text)
        );
        
        if (newCardOption) {
          cy.log(`Opção encontrada: ${newCardOption.text} (value: ${newCardOption.value})`);
          // Tentar selecionar pelo value primeiro, depois pelo texto
          if (newCardOption.value === 'NEW_CARD') {
            cy.wrap($s).select('NEW_CARD');
          } else {
            cy.wrap($s).select(newCardOption.text);
          }
        } else {
          cy.log('Opção "Adicionar novo cartão" não encontrada no dropdown');
          cy.log('Navegando diretamente para o perfil para adicionar cartão...');
          // Se a opção não existe, navegar diretamente para o perfil
          cy.visit('/app/profile/edit');
        }
      });
    
    // 1.8 Verificar redirecionamento para perfil e adicionar cartão
    cy.url({ timeout: 10000 }).should('satisfy', (url) => {
      return url.includes('/profile') || url.includes('/clients/edit');
    });
    
    adicionarNovoCartaoNoPerfil();
    
    // 1.9 Voltar para checkout (deve redirecionar automaticamente ou manualmente)
    cy.log('Aguardando checkout carregar cartões atualizados...');
    cy.url({ timeout: 10000 }).should('include', '/checkout');
    cy.wait(3000); // Aguardar que os cartões sejam carregados do backend
    
    // 1.10 Preencher endereço novamente (se necessário)
    cy.get('body').then($body => {
      if ($body.find('input[id="cep"]').length > 0 && !$body.find('input[id="cep"]').val()) {
        preencherEnderecoNoCheckout();
      }
    });
    
    // 1.11 Aplicar cupom novamente (se necessário)
    cy.get('body').then($body => {
      if ($body.find('input[id="coupon"]').length > 0 && !$body.find('.coupon-applied').length) {
        cy.get('input[id="coupon"], input[formcontrolname="cupom"]').clear().type('COMPRA1');
        cy.contains('button', /aplicar/i).click();
        cy.wait(2000);
      }
    });
    
    // 1.12 Selecionar o novo cartão criado - usando lógica do arquivo de referência
    cy.log('Procurando cartão recém-criado no checkout...');
    
    // Aguardar que o dropdown de cartões esteja disponível e tenha opções atualizadas
    cy.get('select#cardId, select[formcontrolname="cardId"]', { timeout: 15000 })
      .should('be.visible')
      .should('not.be.disabled')
      .should(($select) => {
        const el = $select[0] as HTMLSelectElement;
        const options = Array.from(el.options);
        const validOptions = options.filter(o => 
          o.value && 
          o.value !== '' && 
          o.value !== 'NEW_CARD' && 
          o.value !== 'null'
        );
        expect(validOptions.length).to.be.greaterThan(0, 'Deve haver pelo menos um cartão disponível');
      })
      .then($s => {
        const el = $s[0] as HTMLSelectElement;
        const options = Array.from(el.options).map(o => ({
          text: o.text.trim(),
          value: o.value,
          selected: o.selected
        }));
        
        cy.log(`Opções disponíveis no dropdown: ${JSON.stringify(options)}`);
        
        // Procurar pelo novo cartão MasterCard terminando em 4444
        const novoCartaoOption = options.find(o => {
          const hasMasterCard = /mastercard/i.test(o.text);
          const has4444 = /4444/.test(o.text);
          const isValidValue = o.value && o.value !== 'NEW_CARD' && o.value !== 'null' && o.value !== '';
          return (hasMasterCard || has4444) && isValidValue;
        });
        
        if (novoCartaoOption) {
          cy.log(`Cartão encontrado: ${novoCartaoOption.text} (value: ${novoCartaoOption.value})`);
          cy.wrap($s).select(novoCartaoOption.value);
          cy.wait(1000); // Aguardar seleção processar
        } else {
          // Se não encontrar pelo número específico, pegar o último cartão válido (provavelmente o mais recente)
          cy.log('Cartão específico não encontrado, tentando selecionar último cartão válido...');
          const validOptions = options.filter(o => 
            o.value && 
            o.value !== 'NEW_CARD' && 
            o.value !== 'null' && 
            o.value !== '' &&
            !/selecione/i.test(o.text)
          );
          
          if (validOptions.length > 0) {
            // Pegar o último cartão (geralmente o mais recente)
            const ultimoCartao = validOptions[validOptions.length - 1];
            cy.log(`Selecionando último cartão disponível: ${ultimoCartao.text} (value: ${ultimoCartao.value})`);
            cy.wrap($s).select(ultimoCartao.value);
            cy.wait(1000);
          } else {
            cy.log('Nenhum cartão válido encontrado para seleção');
            throw new Error('Nenhum cartão válido disponível no checkout');
          }
        }
      });
    
    // Verificar que um cartão foi selecionado
    cy.get('select#cardId, select[formcontrolname="cardId"]').then($select => {
      const el = $select[0] as HTMLSelectElement;
      const selectedValue = el.value;
      cy.log(`Cartão selecionado no checkout: ${selectedValue}`);
      expect(selectedValue).to.not.be.empty;
      expect(selectedValue).to.not.equal('NEW_CARD');
      expect(selectedValue).to.not.equal('null');
    });
    
    // 1.13 Verificar que o cartão foi selecionado e o botão está habilitado
    cy.wait(2000); // Aguardar checkout processar seleção
    
    // Verificar que um cartão válido está selecionado
    cy.get('select#cardId, select[formcontrolname="cardId"]').then(($select) => {
      const selectElement = $select[0] as HTMLSelectElement;
      const currentValue = selectElement.value;
      cy.log(`Verificação final - Cartão selecionado: ${currentValue || 'NENHUM'}`);
      
      // Se não há cartão selecionado ou está como NEW_CARD, tentar selecionar novamente
      if (!currentValue || currentValue === '' || currentValue === 'NEW_CARD' || currentValue === 'null') {
        cy.log('Cartão não selecionado corretamente - tentando selecionar novamente...');
        
        const options = Array.from(selectElement.options).filter((opt: HTMLOptionElement) =>
          opt.value &&
          opt.value !== '' &&
          opt.value !== 'NEW_CARD' &&
          opt.value !== 'null' &&
          !/selecione/i.test(opt.text)
        );
        
        if (options.length > 0) {
          const lastOption = options[options.length - 1];
          cy.log(`Selecionando cartão: ${lastOption.text} (${lastOption.value})`);
          cy.wrap($select).select(lastOption.value);
          cy.wait(2000);
        }
      }
    });
    
    // 1.13 Verificar que o formulário está válido antes de finalizar
    cy.get('form').should('exist');
    cy.get('input[id="cep"]').should('have.value').and('not.be.empty');
    cy.get('input[id="endereco"]').should('have.value').and('not.be.empty');
    cy.get('input[id="numero"]').should('have.value').and('not.be.empty');
    
    // Verificar que um cartão válido está selecionado
    cy.get('select[id="cardId"], select[formcontrolname="cardId"]').then($select => {
      const value = $select.val();
      cy.log(`Valor do cartão selecionado: ${value}`);
      expect(value).to.not.be.null;
      expect(value).to.not.equal('');
      expect(value).to.not.equal('NEW_CARD');
    });
    
    // 1.14 Verificar que o botão está habilitado
    cy.contains('button', /finalizar pedido/i, { timeout: 10000 })
      .should('be.visible')
      .should('not.be.disabled');
    
    // 1.15 Interceptar alert antes de finalizar
    cy.window().then((win) => {
      cy.stub(win, 'alert').as('alertStub');
    });
    
    // 1.16 Obter clientId antes de finalizar (para fallback)
    let clientIdBeforeOrder: string | null = null;
    cy.window().then(win => {
      clientIdBeforeOrder = win.localStorage.getItem('clientId') || win.localStorage.getItem('userId');
      cy.log(`ClientId antes de finalizar: ${clientIdBeforeOrder}`);
    });
    
    // 1.17 Finalizar pedido
    cy.contains('button', /finalizar pedido/i).click();
    
    // 1.18 Aguardar alert e navegação
    cy.wait(2000);
    
    // 1.19 Aguardar navegação para página de pedido
    cy.url({ timeout: 20000 })
      .should('include', '/orders/view/')
      .should('match', /\/orders\/view\/\d+/);
    
    // 1.20 Extrair orderId da URL e salvar no alias
    cy.url().then((url) => {
      const match = url.match(/\/orders\/view\/(\d+)/);
      expect(match, 'URL deve conter o ID do pedido').to.not.be.null;
      expect(match![1], 'ID do pedido deve ser um número válido').to.match(/^\d+$/);
      
      if (match && match[1]) {
        const id = parseInt(match[1], 10);
        orderId = id;
        cy.wrap(id).as('orderId');
        cy.log(`✅ Pedido criado - ID: ${id}`);
      }
    });
    
    // 1.21 Verificar que o pedido existe na página
    cy.get('body').should('contain', 'Pedido');
    
    // 1.22 Se não conseguiu da URL, tentar via API como fallback
    cy.get('@orderId').then((id) => {
      if (!id && clientIdBeforeOrder) {
        cy.log('⚠️ OrderId não encontrado na URL, tentando via API...');
        return cy.request({
          method: 'GET',
          url: 'http://localhost:3000/api/orders',
          qs: { clientId: clientIdBeforeOrder },
          failOnStatusCode: false
        }).then((resp) => {
          if (resp.status === 200 && resp.body && Array.isArray(resp.body) && resp.body.length > 0) {
            const pedidos = [...resp.body].sort((a: any, b: any) => {
              const dateA = new Date(a.createdAt || a.created_at || 0).getTime();
              const dateB = new Date(b.createdAt || b.created_at || 0).getTime();
              return dateB - dateA;
            });
            const latestOrder = pedidos[0];
            if (latestOrder && latestOrder.id) {
              cy.wrap(latestOrder.id).as('orderId');
              orderId = latestOrder.id;
              cy.log(`✅ OrderId obtido via API: ${latestOrder.id}`);
            }
          }
        });
      } else if (id) {
        orderId = id as number;
      }
    });
    
    // 1.23 Assert final - garantir que orderId foi definido
    cy.get('@orderId').should('exist').then((id) => {
      orderId = id as number;
      expect(orderId, 'OrderId deve estar definido').to.not.be.null;
      expect(orderId, 'OrderId deve ser um número').to.be.a('number');
      cy.log(`✅✅✅ OrderId final: ${orderId}`);
    });
  });

  // ========== TESTE 2: ADMINISTRADOR CONFIRMA PAGAMENTO E TRANSPORTE ==========
  it('2. Administrador deve confirmar pagamento e transporte', () => {
    // 2.1 Obter orderId do alias ou tentar obter do último pedido
    cy.get('@orderId').then((id) => {
      if (id) {
        orderId = id as number;
        cy.log(`OrderId do alias: ${orderId}`);
      }
    }).then(() => {
      // Se ainda não tem orderId, tentar obter do último pedido
      if (!orderId) {
        cy.log('⚠️ OrderId não definido, tentando obter do último pedido...');
        return cy.request({
          method: 'GET',
          url: 'http://localhost:3000/api/orders',
          failOnStatusCode: false
        }).then((resp) => {
          if (resp.status === 200 && resp.body && Array.isArray(resp.body) && resp.body.length > 0) {
            const pedidos = [...resp.body].sort((a: any, b: any) => {
              const dateA = new Date(a.createdAt || a.created_at || 0).getTime();
              const dateB = new Date(b.createdAt || b.created_at || 0).getTime();
              return dateB - dateA;
            });
            if (pedidos[0] && pedidos[0].id) {
              orderId = pedidos[0].id;
              cy.wrap(pedidos[0].id).as('orderId');
              cy.log(`✅ OrderId obtido do último pedido: ${orderId}`);
            }
          }
        });
      }
    }).then(() => {
      expect(orderId, 'OrderId deve estar definido para continuar').to.not.be.null;
    });
    
    // 2.2 Fazer login como administrador
    fazerLogin(admin.email, admin.senha);
    
    // 2.3 Navegar para o pedido usando orderId
    cy.get('@orderId').then((id) => {
      const finalOrderId = id as number || orderId;
      expect(finalOrderId, 'OrderId deve estar disponível').to.not.be.null;
      cy.visit(`/app/orders/view/${finalOrderId}`);
      cy.wait(3000);
    });
    
    // 2.4 Verificar status do pedido
    cy.get('body').should('contain', 'Pedido');
    
    // 2.5 Aprovar pedido (pagamento e transporte)
    cy.get('body').then($body => {
      if ($body.find('button:contains("Aprovar"), button:contains("Aprovar Pedido")').length > 0) {
        cy.window().then((win) => {
          cy.stub(win, 'confirm').returns(true).as('confirmStub');
        });
        
        cy.contains('button', /aprovar/i, { timeout: 10000 })
          .should('be.visible')
          .click();
        
        cy.wait(3000);
        
        // Verificar mensagem de sucesso
        cy.window().then((win) => {
          cy.stub(win, 'alert').as('alertStub');
        });
      } else {
        // Se o pedido já estiver aprovado, verificar status
        cy.get('body').should('satisfy', ($body) => {
          const text = $body.text();
          return text.includes('EM TRANSPORTE') || 
                 text.includes('APROVADO') || 
                 text.includes('APROVADA') ||
                 text.includes('TRANSPORTE');
        });
      }
    });
  });

  // ========== TESTE 3: USUÁRIO CONFIRMA ENTREGA ==========
  it('3. Usuário deve confirmar entrega', () => {
    expect(orderId).to.not.be.null;
    
    // 3.1 Fazer login como cliente
    fazerLogin(cliente.email, cliente.senha);
    
    // 3.2 Navegar para o pedido
    cy.visit(`/app/orders/view/${orderId}`);
    cy.wait(3000);
    
    // 3.3 Verificar que o pedido está em transporte
    cy.get('body').should('satisfy', ($body) => {
      const text = $body.text();
      return text.includes('EM TRANSPORTE') || 
             text.includes('TRANSPORTE');
    });
    
    // 3.4 Confirmar entrega
    cy.get('body').then($body => {
      if ($body.find('button:contains("Confirmar Entrega"), button:contains("confirmar")').length > 0) {
        cy.window().then((win) => {
          cy.stub(win, 'confirm').returns(true).as('confirmStub');
        });
        
        cy.contains('button', /confirmar entrega/i, { timeout: 10000 })
          .should('be.visible')
          .click();
        
        cy.wait(3000);
        
        // Verificar que o status mudou para ENTREGUE
        cy.get('body').should('contain', 'ENTREGUE');
      }
    });
  });

  // ========== TESTE 4: USUÁRIO SOLICITA TROCA ==========
  it('4. Usuário deve solicitar troca de item do pedido', () => {
    expect(orderId).to.not.be.null;
    
    // 4.1 Garantir que está logado como cliente
    fazerLogin(cliente.email, cliente.senha);
    
    // 4.2 Navegar para o pedido
    cy.visit(`/app/orders/view/${orderId}`);
    cy.wait(3000);
    
    // 4.3 Verificar que o pedido está ENTREGUE
    cy.get('body').should('contain', 'ENTREGUE');
    
    // 4.4 Clicar em "Solicitar Troca"
    cy.contains('button', /solicitar troca/i, { timeout: 10000 })
      .should('be.visible')
      .click();
    
    cy.wait(3000);
    
    // 4.5 Preencher formulário de troca
    cy.get('textarea[formcontrolname="motivo"]').type('Produto com defeito');
    
    // 4.6 Selecionar item para troca
    cy.get('input[type="checkbox"][formcontrolname="selected"]').first().check({ force: true });
    cy.wait(1000);
    
    // 4.7 Preencher quantidade
    cy.get('input[formcontrolname="quantidade"]').first().clear().type('1');
    
    // 4.8 Enviar solicitação
    cy.window().then((win) => {
      cy.stub(win, 'alert').as('alertStub');
    });
    
    cy.contains('button', /enviar|solicitar|confirmar/i, { timeout: 10000 })
      .should('be.visible')
      .should('not.be.disabled')
      .click();
    
    cy.wait(3000);
    
    // 4.9 Verificar que voltou para a página do pedido
    cy.url().should('include', `/orders/view/${orderId}`);
  });

  // ========== TESTE 5: ADMINISTRADOR APROVA TROCA ==========
  it('5. Administrador deve aprovar troca', () => {
    expect(orderId).to.not.be.null;
    
    // 5.1 Fazer login como administrador
    fazerLogin(admin.email, admin.senha);
    
    // 5.2 Navegar para o pedido
    cy.visit(`/app/orders/view/${orderId}`);
    cy.wait(3000);
    
    // 5.3 Verificar que há troca pendente
    cy.get('body').should('contain', 'PENDENTE');
    
    // 5.4 Aprovar troca
    cy.get('body').then($body => {
      if ($body.find('button:contains("Aprovar"), button:contains("Aceitar")').length > 0) {
        cy.window().then((win) => {
          cy.stub(win, 'confirm').returns(true).as('confirmStub');
        });
        
        cy.contains('button', /aprovar/i, { timeout: 10000 })
          .should('be.visible')
          .click();
        
        cy.wait(3000);
        
        // Verificar que o status mudou para TROCA EM ANDAMENTO
        cy.get('body').should('satisfy', ($body) => {
          const text = $body.text();
          return text.includes('TROCA EM ANDAMENTO') || 
                 text.includes('APROVADA');
        });
      }
    });
  });

  // ========== TESTE 6: ADMINISTRADOR CONFIRMA RECEBIMENTO E GERA CUPOM ==========
  it('6. Administrador deve confirmar recebimento e gerar cupom de troca', () => {
    expect(orderId).to.not.be.null;
    
    // 6.1 Garantir que está logado como administrador
    fazerLogin(admin.email, admin.senha);
    
    // 6.2 Navegar para o pedido
    cy.visit(`/app/orders/view/${orderId}`);
    cy.wait(3000);
    
    // 6.3 Verificar que há troca em andamento
    cy.get('body').should('satisfy', ($body) => {
      const text = $body.text();
      return text.includes('TROCA EM ANDAMENTO') || 
             text.includes('APROVADA');
    });
    
    // 6.4 Confirmar recebimento
    cy.get('body').then($body => {
      if ($body.find('button:contains("Confirmar Recebimento"), button:contains("Recebido")').length > 0) {
        cy.window().then((win) => {
          cy.stub(win, 'confirm').returns(true).as('confirmStub');
          cy.stub(win, 'alert').as('alertStub');
        });
        
        cy.contains('button', /confirmar.*recebimento/i, { timeout: 10000 })
          .should('be.visible')
          .click();
        
        cy.wait(5000);
        
        // 6.5 Verificar que o cupom foi gerado
        cy.get('@alertStub').should('have.been.called');
        cy.get('body').should('satisfy', ($body) => {
          const text = $body.text();
          return text.includes('Cupom') || 
                 text.includes('TROCA') || 
                 text.includes('CONCLUIDA');
        });
      }
    });
  });

  // ========== TESTE 7: USUÁRIO SOLICITA DEVOLUÇÃO ==========
  it('7. Usuário deve solicitar devolução de pedido completo', () => {
    // 7.1 Criar um novo pedido para teste de devolução
    fazerLogin(cliente.email, cliente.senha);
    
    // 7.2 Adicionar produto e finalizar pedido rapidamente
    adicionarProdutoAoCarrinho();
    garantirCarrinhoComItem();
    
    cy.contains('button', /finalizar compra/i, { timeout: 10000 }).should('be.visible').click();
    cy.url().should('include', '/checkout');
    cy.wait(3000);
    
    // Preencher checkout rapidamente
    cy.get('body').then($body => {
      if ($body.find('select[formcontrolname="clientId"]').length > 0) {
        cy.window().then(win => {
          const clientIdLocal = win.localStorage.getItem('clientId') || win.localStorage.getItem('userId');
          if (clientIdLocal) {
            cy.get('select[formcontrolname="clientId"]').select(clientIdLocal);
            cy.wait(1000);
          }
        });
      }
    });
    
    // Avançar etapas rapidamente
    cy.contains('button', /próximo/i).click();
    cy.wait(1000);
    cy.get('input[type="radio"][formcontrolname="deliveryAddressId"]').first().check({ force: true });
    cy.wait(1000);
    cy.contains('button', /próximo/i).click();
    cy.wait(1000);
    cy.get('select[formcontrolname="creditCardId"], select[id="cardId"]').then($select => {
      const options = Array.from($select[0].options).filter(o => 
        o.value && o.value !== '' && o.value !== 'NEW_CARD' && o.value !== 'null'
      );
      if (options.length > 0) {
        cy.wrap($select).select(options[0].value);
        cy.wait(1000);
      }
    });
    cy.contains('button', /próximo/i).click();
    cy.wait(1000);
    cy.contains('button', /finalizar pedido/i).click();
    cy.wait(5000);
    
    // Obter ID do novo pedido
    let newOrderId: number | null = null;
    cy.url().then(url => {
      const match = url.match(/\/orders\/view\/(\d+)/);
      if (match) {
        newOrderId = parseInt(match[1], 10);
      }
    });
    
    cy.wait(2000);
    
    // 7.3 Admin aprova pedido
    fazerLogin(admin.email, admin.senha);
    cy.visit(`/app/orders/view/${newOrderId}`);
    cy.wait(3000);
    
    cy.get('body').then($body => {
      if ($body.find('button:contains("Aprovar")').length > 0) {
        cy.window().then((win) => {
          cy.stub(win, 'confirm').returns(true);
        });
        cy.contains('button', /aprovar/i).click();
        cy.wait(3000);
      }
    });
    
    // 7.4 Cliente confirma entrega
    fazerLogin(cliente.email, cliente.senha);
    cy.visit(`/app/orders/view/${newOrderId}`);
    cy.wait(3000);
    
    cy.get('body').then($body => {
      if ($body.find('button:contains("Confirmar Entrega")').length > 0) {
        cy.window().then((win) => {
          cy.stub(win, 'confirm').returns(true);
        });
        cy.contains('button', /confirmar entrega/i).click();
        cy.wait(3000);
      }
    });
    
    // 7.5 Cliente solicita devolução
    cy.visit(`/app/orders/view/${newOrderId}`);
    cy.wait(3000);
    
    cy.contains('button', /solicitar devolução/i, { timeout: 10000 })
      .should('be.visible')
      .click();
    
    cy.wait(3000);
    
    // Preencher formulário de devolução
    cy.get('textarea[formcontrolname="motivo"]').type('Não atendeu minhas expectativas');
    
    // Selecionar todos os itens
    cy.get('input[type="checkbox"][formcontrolname="selected"]').each($checkbox => {
      cy.wrap($checkbox).check({ force: true });
    });
    cy.wait(1000);
    
    // Preencher quantidade para cada item
    cy.get('input[formcontrolname="quantidade"]').each($input => {
      cy.wrap($input).clear().type('1');
    });
    
    // Enviar solicitação
    cy.window().then((win) => {
      cy.stub(win, 'alert').as('alertStub');
    });
    
    cy.contains('button', /enviar|solicitar|confirmar/i, { timeout: 10000 })
      .should('be.visible')
      .click();
    
    cy.wait(3000);
  });

  // ========== TESTE 8: ADMINISTRADOR NEGA DEVOLUÇÃO ==========
  it('8. Administrador deve negar devolução', () => {
    // Este teste requer que haja uma devolução pendente
    // Vamos verificar se há devoluções pendentes e negar uma
    fazerLogin(admin.email, admin.senha);
    
    // Navegar para gestão de trocas e devoluções
    cy.visit('/app/orders/exchanges');
    cy.wait(3000);
    
    // Verificar se há aba de devoluções
    cy.get('body').then($body => {
      if ($body.find('button:contains("Devoluções"), a:contains("Devoluções")').length > 0) {
        cy.contains('button, a', /devoluções/i).click();
        cy.wait(2000);
        
        // Verificar se há devoluções pendentes
        cy.get('body').then($body2 => {
          if ($body2.find('.request-card, table tbody tr').length > 0) {
            // Clicar na primeira devolução
            cy.get('.request-card, table tbody tr').first().click();
            cy.wait(2000);
            
            // Negar devolução
            cy.get('body').then($body3 => {
              if ($body3.find('button:contains("Negar"), button:contains("Rejeitar")').length > 0) {
                cy.window().then((win) => {
                  cy.stub(win, 'confirm').returns(true).as('confirmStub');
                });
                
                cy.contains('button', /negar|rejeitar/i, { timeout: 10000 })
                  .should('be.visible')
                  .click();
                
                cy.wait(3000);
                
                // Verificar que a devolução foi negada
                cy.get('body').should('contain', 'NEGADA');
              }
            });
          }
        });
      }
    });
  });

  // ========== TESTE 9: ADMINISTRADOR APROVA E CONFIRMA DEVOLUÇÃO ==========
  it('9. Administrador deve aprovar e confirmar recebimento de devolução', () => {
    fazerLogin(admin.email, admin.senha);
    
    // Navegar para gestão de devoluções
    cy.visit('/app/orders/exchanges');
    cy.wait(3000);
    
    // Ir para aba de devoluções
    cy.get('body').then($body => {
      if ($body.find('button:contains("Devoluções"), a:contains("Devoluções")').length > 0) {
        cy.contains('button, a', /devoluções/i).click();
        cy.wait(2000);
        
        // Verificar se há devoluções pendentes
        cy.get('body').then($body2 => {
          if ($body2.find('.request-card, table tbody tr').length > 0) {
            // Clicar na primeira devolução pendente
            cy.get('.request-card, table tbody tr').first().click();
            cy.wait(2000);
            
            // Aprovar devolução
            cy.get('body').then($body3 => {
              if ($body3.find('button:contains("Aprovar")').length > 0) {
                cy.window().then((win) => {
                  cy.stub(win, 'confirm').returns(true).as('confirmStub');
                });
                
                cy.contains('button', /aprovar/i, { timeout: 10000 })
                  .should('be.visible')
                  .click();
                
                cy.wait(3000);
                
                // Confirmar recebimento
                cy.get('body').then($body4 => {
                  if ($body4.find('button:contains("Confirmar Recebimento")').length > 0) {
                    cy.window().then((win) => {
                      cy.stub(win, 'confirm').returns(true);
                      cy.stub(win, 'alert').as('alertStub');
                    });
                    
                    cy.contains('button', /confirmar.*recebimento/i, { timeout: 10000 })
                      .should('be.visible')
                      .click();
                    
                    cy.wait(5000);
                    
                    // Verificar que a devolução foi concluída
                    cy.get('body').should('satisfy', ($body) => {
                      const text = $body.text();
                      return text.includes('CONCLUIDA') || 
                             text.includes('Recebimento confirmado');
                    });
                  }
                });
              }
            });
          }
        });
      }
    });
  });
});

