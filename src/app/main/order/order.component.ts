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
    // Check if we need to show only current user's orders
    this.isProfileMode = this.auth.isClient();
    this.reload();
  }

  reload(): void {
    const allOrders = this.orderService.getAll();
    
    if (this.isProfileMode) {
      // For clients, filter by current user ID
      const currentUserId = this.auth.getUserId();
      if (currentUserId) {
        this.orders = allOrders.filter(order => order.clientId === currentUserId);
      } else {
        console.warn('User ID not found for filtering orders');
        this.orders = [];
      }
    } else {
      // For admin, show all orders
      this.orders = allOrders;
    }
  }

  newOrder(): void {
    this.router.navigate(['/app/order/new']);
  }

  view(order: Order): void {
    console.log('OrderComponent.view: navegando para pedido', order.id);
    this.router.navigate(['/app/order/view', order.id]);
  }

  markPaid(order: Order): void {
    this.orderService.updateStatus(order.id, 'PAGO');
    this.reload();
  }

  cancel(order: Order): void {
    if (!confirm(`Cancelar o pedido #${order.id}?`)) return;
    this.orderService.updateStatus(order.id, 'CANCELADO');
    this.reload();
  }

  send(order: Order): void {
    const ok = this.orderService.transition(order.id, 'TRANSPORTE', 'operador');
    if (!ok) alert('Transição inválida (Enviar)');
    this.reload();
  }

  deliver(order: Order): void {
    const ok = this.orderService.transition(order.id, 'ENTREGUE', 'operador');
    if (!ok) alert('Transição inválida (Confirmar entrega)');
    this.reload();
  }

  remove(order: Order): void {
    if (!confirm(`Excluir o pedido #${order.id}?`)) return;
    this.orderService.delete(order.id);
    this.reload();
  }
}
