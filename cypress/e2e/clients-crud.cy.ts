describe('CRUD de Clientes', () => {
  const cliente = {
    nome: 'João Teste',
    email: 'joao@teste.com',
    cpf: '12345678900',
    nascimento: '2000-01-01',
    senha: '123456',
    ddd: '11',
    numero: '999999999'
  };

  const endereco = {
    logradouro: 'Rua das Flores',
    numero: '123',
    bairro: 'Centro',
    cep: '12345000',
    cidade: 'São Paulo',
    estado: 'SP',
    pais: 'Brasil'
  };

  const cartao = {
    numero: '4111111111111111',
    nomeImpresso: 'JOAO TESTE',
    bandeira: 'Visa',
    codigoSeguranca: '123'
  };

  beforeEach(() => {
    cy.visit('/clients');
    cy.wait(1000);
    cy.get('h1').should('contain', 'Clientes');
  });

  it('Deve listar clientes', () => {
    cy.get('table tbody tr').its('length').should('be.gte', 0);
  });

  it('Deve criar um novo cliente', () => {
    cy.contains('Novo cliente').should('be.visible').click();

    // === Etapa 1 ===
    cy.get('select[formcontrolname="genero"]').select('Masculino');
    cy.get('input[formcontrolname="nome"]').type(cliente.nome);
    cy.get('input[formcontrolname="email"]').type(cliente.email);
    cy.get('input[formcontrolname="cpf"]').type(cliente.cpf);
    cy.get('input[formcontrolname="dataNascimento"]').type(cliente.nascimento);
    cy.get('input[formcontrolname="senha"]').type(cliente.senha);

    cy.get('select[formcontrolname="tipo"]').select('celular', { force: true });
    cy.get('input[formcontrolname="ddd"]').type(cliente.ddd);
    cy.get('input[formcontrolname="numero"]').type(cliente.numero);
    cy.contains('Próxima etapa').click();

    // === Etapa 2 ===
    cy.get('input[formcontrolname="logradouro"]').type(endereco.logradouro);
    cy.get('input[formcontrolname="numero"]').type(endereco.numero);
    cy.get('input[formcontrolname="bairro"]').type(endereco.bairro);
    cy.get('input[formcontrolname="cep"]').type(endereco.cep);
    cy.get('input[formcontrolname="cidade"]').type(endereco.cidade);
    cy.get('input[formcontrolname="estado"]').type(endereco.estado);
    cy.get('input[formcontrolname="pais"]').type(endereco.pais);

    cy.contains('Adicionar Endereço').click();
    cy.get('div.entrega input[formcontrolname="logradouro"]').type('Rua Secundária');
    cy.get('div.entrega input[formcontrolname="numero"]').type('456');
    cy.get('div.entrega input[formcontrolname="bairro"]').type('Bairro Novo');
    cy.get('div.entrega input[formcontrolname="cep"]').type('12345001');
    cy.get('div.entrega input[formcontrolname="cidade"]').type('São Paulo');
    cy.get('div.entrega input[formcontrolname="estado"]').type('SP');
    cy.get('div.entrega input[formcontrolname="pais"]').type('Brasil');
    cy.contains('Próxima etapa').click();

    // === Etapa 3 ===
    cy.contains('Adicionar Cartão').click();
    cy.get('div.cartao input[formcontrolname="numero"]').type(cartao.numero);
    cy.get('div.cartao input[formcontrolname="nomeImpresso"]').type(cartao.nomeImpresso);
    cy.get('div.cartao select[formcontrolname="bandeira"]').select(cartao.bandeira);
    cy.get('div.cartao input[formcontrolname="codigoSeguranca"]').type(cartao.codigoSeguranca);
    cy.get('div.cartao input[type="checkbox"][formcontrolname="preferencial"]').check({ force: true });
    cy.get('button[type="submit"]').should('be.enabled').click();
    cy.url().should('include', '/clients');
  });

  it('Deve pesquisar cliente pelo nome', () => {
    cy.get('input[placeholder="Pesquisar por nome, email ou CPF"]')
      .clear()
      .type(cliente.nome);

    cy.contains('Pesquisar').click();

    cy.get('table tbody', { timeout: 10000 })
      .should('contain', cliente.nome);
  });

  it('Deve editar cliente', () => {
    cy.contains('Editar').first().click();
    cy.get('input[formcontrolname="nome"]').clear().type('João Editado');
    cy.contains('Próxima etapa').click();
    cy.contains('Próxima etapa').click();

    cy.get('button[type="submit"]').should('be.enabled').click();
    cy.url().should('include', '/clients');

    // ✅ Aguarda atualização
    cy.get('table', { timeout: 5000 }).should('contain', 'João Editado');
  });

  it('Deve excluir cliente', () => {
    cy.contains('Excluir').first().click();
    cy.on('window:confirm', () => true);

    // ✅ Espera lista atualizar
    cy.wait(500);
    cy.get('table', { timeout: 5000 }).should('not.contain', 'João Editado');
  });
});
