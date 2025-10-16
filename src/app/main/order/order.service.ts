import { Injectable } from '@angular/core';
import { StockService } from '../stock/stock.service';

export type PaymentStatus = 'PENDENTE' | 'APROVADO' | 'REPROVADO' | 'ESTORNADO';

export type OrderStatus =
  | 'RASCUNHO'
  | 'EM ABERTO'
  | 'PROCESSANDO'
  | 'APROVADA'
  | 'REPROVADA'
  | 'TRANSPORTE'
  | 'ENTREGUE'
  | 'CANCELADO';

export interface OrderItem {
  cdId: number;
  titulo: string;
  quantidade: number;
  valorUnitario: number;
  subtotal: number;
}

export interface Order {
  id: number;
  clientId: number;
  clientName: string;
  items: OrderItem[];
  total: number;
  desconto?: number;
  cupom?: string | null;
  cardId?: number | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: Date;
  updatedAt?: Date;
  history?: Array<{
    at: Date;
    from: OrderStatus;
    to: OrderStatus;
    by: string;
    reason?: string;
  }>;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly LS_KEY = 'orders_v1';
  private orders: Order[] = [];
  private nextId = 1;

  private allowed: Record<OrderStatus, OrderStatus[]> = {
    RASCUNHO: ['PROCESSANDO', 'CANCELADO'],
    'EM ABERTO': ['APROVADA', 'REPROVADA', 'PROCESSANDO', 'CANCELADO'],
    PROCESSANDO: ['APROVADA', 'REPROVADA', 'CANCELADO'],
    APROVADA: ['TRANSPORTE', 'CANCELADO'],
    REPROVADA: ['CANCELADO'],
    TRANSPORTE: ['ENTREGUE', 'CANCELADO'],
    ENTREGUE: [],
    CANCELADO: [],
  };

  constructor(private stockService: StockService) {
    this.load();
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(this.LS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as any[];
      this.orders = (parsed ?? []).map((o) => this.ensureDefaults(o));
      const maxId = this.orders.reduce((m, o) => Math.max(m, o.id), 0);
      this.nextId = maxId + 1;
    } catch {
      this.orders = [];
      this.nextId = 1;
    }
  }

  private persist(): void {
    localStorage.setItem(this.LS_KEY, JSON.stringify(this.orders));
  }

  getAll(): Order[] {
    return this.orders.map((o) => this.ensureDefaults(o));
  }

  getById(id: number): Order | undefined {
    const o = this.orders.find((x) => x.id === id);
    return o ? this.ensureDefaults(o) : undefined;
  }

    create(order: Omit<Order, 'id' | 'createdAt' | 'status' | 'paymentStatus'>): void {
  const now = new Date();
  const full: Order = {
    ...order,
    desconto: order.desconto ?? 0,
    cupom: order.cupom ?? null,
    id: this.nextId++,
    createdAt: now,
    updatedAt: now,
    status: 'EM ABERTO',
    paymentStatus: 'PENDENTE',
    history: [],
  };
  this.orders.push(full);
  this.persist();
}


  update(order: Order): void {
    const idx = this.orders.findIndex((o) => o.id === order.id);
    if (idx !== -1) {
      this.orders[idx] = this.ensureDefaults({
        ...this.orders[idx],
        ...order,
        updatedAt: new Date(),
      });
      this.persist();
    }
  }

  delete(id: number): void {
    this.orders = this.orders.filter((o) => o.id !== id);
    this.persist();
  }

  transition(id: number, to: OrderStatus, by: string = 'system', reason?: string): boolean {
    const order = this.getById(id);
    if (!order) return false;

    const can = this.allowed[order.status]?.includes(to);
    if (!can) return false;

    if (to === 'APROVADA') order.paymentStatus = 'APROVADO';
    if (to === 'REPROVADA') order.paymentStatus = 'REPROVADO';
    if (to === 'CANCELADO' && order.paymentStatus === 'APROVADO') {
      order.paymentStatus = 'ESTORNADO';
    }

    if (to === 'APROVADA') {
      this.stockService.decrease(
        order.items.map((it) => ({
          cdId: it.cdId,
          quantidade: it.quantidade,
        }))
      );
    }

    if (to === 'CANCELADO' || to === 'REPROVADA') {
      if (
        order.status === 'PROCESSANDO' ||
        order.status === 'APROVADA' ||
        order.status === 'EM ABERTO'
      ) {
        this.stockService.increase(
          order.items.map((it) => ({
            cdId: it.cdId,
            quantidade: it.quantidade,
          }))
        );
      }
    }

    order.history = order.history ?? [];
    order.history.push({ at: new Date(), from: order.status, to, by, reason });
    order.status = to;
    order.updatedAt = new Date();

    const idx = this.orders.findIndex((o) => o.id === order.id);
    if (idx !== -1) this.orders[idx] = order;
    this.persist();

    return true;
  }

  updateStatus(id: number, legacy: string): void {
    const map = (s: string): OrderStatus | undefined => {
      const x = s.toUpperCase();
      if (x === 'PAGO') return 'APROVADA';
      if (x === 'CANCELADO') return 'CANCELADO';
      if (x === 'ABERTO' || x === 'PROCESSANDO') return 'PROCESSANDO';
      if (x === 'REPROVADO' || x === 'REPROVADA') return 'REPROVADA';
      if (x === 'ENTREGUE') return 'ENTREGUE';
      if (x === 'TRANSPORTE' || x === 'EM TRANSPORTE' || x === 'EM TRÂNSITO') return 'TRANSPORTE';
      return undefined;
    };
    const to = map(legacy);
    if (to) this.transition(id, to, 'compat');
  }

  private ensureDefaults(o: any): Order {
    const status = this.normalizeStatus(o.status);
    const paymentStatus = this.normalizePayment(o.paymentStatus, status);
    return {
      id: o.id,
      clientId: o.clientId,
      clientName: o.clientName,
      items: (o.items ?? []) as OrderItem[],
      total: Number(o.total ?? 0),
      desconto: Number(o.desconto ?? 0),
      cupom: o.cupom ?? null,
      createdAt: o.createdAt ? new Date(o.createdAt) : new Date(),
      updatedAt: o.updatedAt ? new Date(o.updatedAt) : undefined,
      history: o.history ?? [],
      status,
      paymentStatus,
    };
  }

  private normalizeStatus(s: any): OrderStatus {
    if (!s) return 'EM ABERTO';
    const x = String(s).toUpperCase();
    if (x === 'EM ABERTO') return 'EM ABERTO';
    if (x === 'ABERTO' || x === 'PROCESSANDO') return 'PROCESSANDO';
    if (x === 'PAGO' || x === 'APROVADA') return 'APROVADA';
    if (x === 'REPROVADO' || x === 'REPROVADA') return 'REPROVADA';
    if (x === 'TRANSPORTE' || x === 'EM TRANSPORTE' || x === 'EM TRÂNSITO') return 'TRANSPORTE';
    if (x === 'ENTREGUE') return 'ENTREGUE';
    if (x === 'CANCELADO') return 'CANCELADO';
    return 'EM ABERTO';
  }

  private normalizePayment(p: any, status: OrderStatus): PaymentStatus {
    if (p) {
      const x = String(p).toUpperCase();
      if (x === 'PENDENTE') return 'PENDENTE';
      if (x === 'APROVADO') return 'APROVADO';
      if (x === 'REPROVADO') return 'REPROVADO';
      if (x === 'ESTORNADO') return 'ESTORNADO';
    }
    if (status === 'APROVADA') return 'APROVADO';
    if (status === 'REPROVADA') return 'REPROVADO';
    return 'PENDENTE';
  }
}
