import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { Order, OrderService } from './order.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-order',
  templateUrl: './order.component.html',
  styleUrls: ['./order.component.scss']
})
export class OrderComponent implements OnInit {
  orders: Order[] = [];
  isProfileMode = false; // If true, show only current user's orders

  constructor(
    private orderService: OrderService,
    private router: Router,
    private route: ActivatedRoute,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.isProfileMode = this.auth.isClient();
    this.reload();
  }

  reload(): void {

    this.orderService.getAll().subscribe({
      next: (allOrders) => {
        if (this.isProfileMode) {

          const clientId = this.auth.getClientId();
          const userId = this.auth.getUserId();
          const targetId = clientId || userId;
          
          if (targetId) {
            this.orders = allOrders.filter(order => order.clientId === targetId);
          } else {
            console.warn('Client ID or User ID not found for filtering orders');
            this.orders = [];
          }
        } else {

          this.orders = allOrders;
        }
      },
      error: (err) => {
        console.error('Erro ao carregar pedidos:', err);
        this.orders = [];
      }
    });
  }

  newOrder(): void {
    this.router.navigate(['/app/orders/new']);
  }

  view(order: Order): void {
    console.log('OrderComponent.view: navegando para pedido', order.id);
    this.router.navigate(['/app/orders/view', order.id]);
  }

  markPaid(order: Order): void {
    this.orderService.updateStatus(order.id, 'APROVADA', 'APROVADO').subscribe({
      next: () => this.reload(),
      error: (err) => {
        console.error('Erro ao marcar como pago:', err);
        alert('Erro ao atualizar status do pedido');
      }
    });
  }

  cancel(order: Order): void {
    if (!confirm(`Cancelar o pedido #${order.id}?`)) return;
    this.orderService.transition(order.id, 'CANCELADO', 'operador').subscribe({
      next: (success) => {
        if (success) {
          this.reload();
        } else {
          alert('Não foi possível cancelar o pedido');
        }
      },
      error: (err) => {
        console.error('Erro ao cancelar pedido:', err);
        alert('Erro ao cancelar pedido');
      }
    });
  }

  send(order: Order): void {
    this.orderService.transition(order.id, 'TRANSPORTE', 'operador').subscribe({
      next: (success) => {
        if (!success) alert('Transição inválida (Enviar)');
        this.reload();
      },
      error: (err) => {
        console.error('Erro ao enviar pedido:', err);
        alert('Erro ao atualizar status do pedido');
      }
    });
  }

  deliver(order: Order): void {
    this.orderService.transition(order.id, 'ENTREGUE', 'operador').subscribe({
      next: (success) => {
        if (!success) alert('Transição inválida (Confirmar entrega)');
        this.reload();
      },
      error: (err) => {
        console.error('Erro ao confirmar entrega:', err);
        alert('Erro ao atualizar status do pedido');
      }
    });
  }

  remove(order: Order): void {
    if (!confirm(`Excluir o pedido #${order.id}?`)) return;
    this.orderService.delete(order.id);
    this.reload();
  }

  getStatusClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'EM ABERTO': 'status-em-aberto',
      'PROCESSANDO': 'status-processando',
      'APROVADA': 'status-aprovada',
      'TRANSPORTE': 'status-transporte',
      'ENTREGUE': 'status-entregue',
      'CANCELADO': 'status-cancelado'
    };
    return statusMap[status] || 'status-default';
  }

  getPaymentClass(paymentStatus: string): string {
    const paymentMap: { [key: string]: string } = {
      'PENDENTE': 'payment-pendente',
      'APROVADO': 'payment-aprovado',
      'RECUSADO': 'payment-recusado'
    };
    return paymentMap[paymentStatus] || 'payment-default';
  }
}
