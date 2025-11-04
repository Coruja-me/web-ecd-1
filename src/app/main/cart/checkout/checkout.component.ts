import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CartService } from '../cart.service';
import { OrderService } from '../../order/order.service';
import { StockService } from '../../stock/stock.service';
import { ClientService } from '../../clients/clients.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit {
  form!: FormGroup;
  state = this.cart.get();
  couponCode: string = '';
  clientCards: any[] = [];
  selectedCardId: number | null = null;

  constructor(
    private fb: FormBuilder,
    public cart: CartService,
    private orders: OrderService,
    private stock: StockService,
    private clientsService: ClientService,
    private router: Router,
    private auth: AuthService,
  ) {}

  ngOnInit(): void {
    // Verificar se voltou do perfil após adicionar cartão
    const checkoutReturn = sessionStorage.getItem('checkout_return');
    if (checkoutReturn) {
      try {
        const returnData = JSON.parse(checkoutReturn);
        sessionStorage.removeItem('checkout_return');
        // Garantir que o cliente está selecionado
        if (returnData.clientId) {
          this.cart.setClient(returnData.clientId);
        }
      } catch (e) {
        console.error('Erro ao restaurar checkout:', e);
      }
    }

    this.resolveClientFromEmail();

    this.form = this.fb.group({
      cep: ['', [Validators.required, Validators.minLength(8)]],
      endereco: ['', Validators.required],
      numero: ['', Validators.required],
      complemento: [''],
      cupom: [''],
      cardId: [null, Validators.required]
    });

    this.prefillAddressFromClient();

    this.cart.selectedClientId$.subscribe(() => {
      this.prefillAddressFromClient();
      this.loadClientCards();
    });

    this.state = this.cart.get();

    // Recarregar cartões após um delay para garantir que os serviços foram atualizados
    setTimeout(() => {
      this.loadClientCards();
    }, 300);
  }

  private resolveClientFromEmail(): void {
    const userId = this.auth.getUserId();
    if (!userId) {
      console.warn('No userId found in auth service');
      return;
    }

    this.cart.setClient(userId);
    this.state = this.cart.get();
    this.prefillAddressFromClient();
    this.loadClientCards();
  }

loadClientCards(): void {
  const clientId = this.state.clientId;
  
  if (!clientId) {
    console.warn('No client ID found, resolving by email...');
    this.resolveClientFromEmail();
    return;
  }

  this.clientsService.getById(clientId).subscribe({
    next: (client: any) => {
      let cards = client?.cartoes || client?.cartao || client?.cards || [];

      if (typeof cards === 'string') {
        try {
          cards = JSON.parse(cards);
        } catch (e) {
          console.warn('Cartões não estavam em formato JSON:', cards);
          cards = [];
        }
      }

      if (!Array.isArray(cards)) {
        cards = [];
      }

      this.clientCards = cards.map((c: any, i: number) => ({
        id: c.id || i + 1,
        numero: c.numero || c.cardNumber || '',
        bandeira: c.bandeira || c.brand || 'Cartão',
        validade: c.validade || '',
        titular: c.titular || ''
      }));
      
      if (this.clientCards.length === 0) {
        console.warn('Nenhum cartão encontrado para o cliente');
      }
    },
    error: (err) => {
      console.error('Erro ao carregar cartões:', err);
      this.clientCards = [];
    }
  });
}

  applyCoupon(): void {
    const code = this.form.get('cupom')?.value?.trim();
    if (!code) {
      alert('Informe o código do cupom.');
      return;
    }

    this.state = { ...this.cart.applyCoupon(code) };
  }

  calcFrete(): void {
    const cep = this.form.get('cep')?.value;
    if (!cep || cep.length < 8) return;

    const frete = 10;
    const st = this.cart.get();
    st.frete = frete;
    this.state = { ...st, totalComDesconto: st.totalComDesconto + frete };
  }

  confirmar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const resumo = this.cart.get();
    if (!resumo.items.length || !resumo.clientId) {
      alert('Carrinho vazio ou cliente não selecionado.');
      return;
    }

    this.clientsService.getById(Number(resumo.clientId)).subscribe(cliente => {
      const items = resumo.items.map(it => ({
        cdId: it.cdId,
        titulo: it.titulo,
        quantidade: it.quantidade,
        valorUnitario: it.valorUnitario,
        subtotal: it.valorUnitario * it.quantidade,
      }));

      const total = resumo.totalComDesconto ?? resumo.subtotal;

      this.orders.create({
        clientId: resumo.clientId!,
        clientName: cliente?.nome || 'Cliente',
        items,
        total,
        desconto: resumo.desconto || 0,
        cupom: resumo.cupom || null,
        cardId: this.form.get('cardId')?.value
      }).subscribe({
        next: (newOrder) => {
          if (!newOrder) {
            alert('Falha ao criar pedido.');
            return;
          }

          const cardId = this.form.get('cardId')?.value;
          if (cardId) {
            alert(`Pagamento aprovado com cartão: ****${String(cardId).slice(-4)}`);
          } else {
            alert('Pedido criado com sucesso! O pagamento será processado separadamente.');
          }

          this.orders.transition(newOrder.id, 'APROVADA', 'checkout').subscribe({
            next: () => {
              this.cart.clearAll();
              this.router.navigate(['/app/orders/view', newOrder.id]);
            },
            error: (err) => {
              console.error('Erro ao fazer transição do pedido:', err);
              this.cart.clearAll();
              this.router.navigate(['/app/orders/view', newOrder.id]);
            }
          });
        },
        error: (err) => {
          console.error('Erro ao criar pedido:', err);
          alert('Erro ao criar pedido. Tente novamente.');
        }
      });
    });
  }

  cancelar(): void {
    this.router.navigate(['/app/cart']);
  }

  onCardChange(): void {
    const cardId = this.form.get('cardId')?.value;
    if (cardId === 'NEW_CARD') {
      const clientId = this.state.clientId;
      if (clientId) {
        // Remover validação temporariamente para permitir redirecionamento
        this.form.get('cardId')?.clearValidators();
        this.form.get('cardId')?.updateValueAndValidity();
        
        // Salvar estado do checkout no sessionStorage
        sessionStorage.setItem('checkout_return', JSON.stringify({
          clientId: clientId,
          step: 3
        }));
        // Redirecionar para edição do perfil do cliente
        this.router.navigate(['/app/profile/edit', clientId], { queryParams: { returnToCheckout: true } });
      } else {
        alert('Cliente não identificado. Por favor, faça login novamente.');
        this.form.get('cardId')?.setValue(null);
      }
    } else {
      // Restaurar validação quando um cartão válido é selecionado
      this.form.get('cardId')?.setValidators([Validators.required]);
      this.form.get('cardId')?.updateValueAndValidity();
    }
  }

  private prefillAddressFromClient(): void {
    const st = this.cart.get();
    const clientId = st.clientId;
    if (!clientId) { this.resolveClientFromEmail(); return; }

    this.clientsService.getById(Number(clientId)).subscribe((client: any) => {
    let e = client?.enderecoResidencial || {};
    if (typeof e === 'string') {
      try { e = JSON.parse(e); } catch { e = {}; }
    }
    if (!e || !e.cep) {
      console.warn('Nenhum endereço encontrado ou CEP ausente');
      return;
    }

    this.form.patchValue({
      cep: e.cep ?? '',
      endereco: e.logradouro ?? '',
      numero: e.numero ?? '',
      complemento: e.observacoes ?? ''
    }, { emitEvent: false });
  }, () => this.resolveClientFromEmail() );
}
}
