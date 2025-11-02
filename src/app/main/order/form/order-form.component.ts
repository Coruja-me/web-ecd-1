import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientService, Client } from '../../clients/clients.service';
import { StockService, Cd } from '../../stock/stock.service';
import { OrderService, Order } from '../order.service';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-order-form',
  templateUrl: './order-form.component.html',
  styleUrls: ['./order-form.component.scss']
})
export class OrderFormComponent implements OnInit {
  form!: FormGroup;
  clients: Client[] = [];
  cds: Cd[] = [];
  orderId?: number;
  viewMode = false;
  order?: Order;
  isClient = false; // Track if current user is a client (not admin)

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private clientsService: ClientService,
    public stockService: StockService,
    private orderService: OrderService,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    console.log('OrderFormComponent.ngOnInit iniciado');

    this.isClient = this.auth.getRole() === 'CLIENT';
    
    this.form = this.fb.group({
      clientId: [null, Validators.required],
      clientName: [{ value: '', disabled: true }],
      items: this.fb.array([]),
      total: [{ value: 0, disabled: true }],
      desconto: [{ value: 0, disabled: true }],
      cupom: [{ value: '', disabled: true }]
    });

    this.viewMode = this.route.snapshot.data['viewMode'] === true;
    console.log('OrderFormComponent.viewMode:', this.viewMode);


    if (!this.isClient) {
      this.clientsService.getAll().subscribe(list => {
        this.clients = list;

        this.form.get('clientId')?.valueChanges.subscribe(id => {
          const c = this.clients.find(cl => cl.id === Number(id));
          this.form.get('clientName')?.setValue(c ? c.nome : '');
        });

        this.loadOrderIfNeeded();
      });
    } else {

      this.clientsService.getAll().subscribe(list => {
        this.clients = list;

        this.loadOrderIfNeeded();
      });
    }

    this.stockService.getAll().subscribe({
      next: (cds) => {
        this.cds = cds;
      }
    });

    const idParam = this.route.snapshot.paramMap.get('id');
    console.log('OrderFormComponent.idParam:', idParam);
    if (idParam) {
      this.orderId = Number(idParam);


      if (this.clients.length > 0) {
        this.loadOrderIfNeeded();
      }
    } else {
      this.addItem();
      this.recalcTotal();
    }
  }

  private loadOrderIfNeeded(): void {
    if (!this.orderId) return;

    this.orderService.getById(this.orderId).subscribe({
      next: (order) => {
        if (!order) {
          console.log('OrderFormComponent: pedido não encontrado, redirecionando');
          this.router.navigate(['/app/orders']);
          return;
        }
        console.log('OrderFormComponent.order encontrado:', order);
        this.order = order;

        const applyViewMode = () => {
          if (this.viewMode) {
            this.form.disable();

            this.items.controls.forEach(itemGroup => {
              itemGroup.get('cdId')?.enable({ emitEvent: false });
              itemGroup.get('titulo')?.enable({ emitEvent: false });
              itemGroup.get('quantidade')?.enable({ emitEvent: false });
              itemGroup.get('valorUnitario')?.enable({ emitEvent: false });
              itemGroup.get('subtotal')?.enable({ emitEvent: false });
            });
          }
        };

        if (!order.clientName && order.clientId) {

          const client = this.clients.find(c => c.id === order.clientId);
          if (client) {
            order.clientName = client.nome;
            this.loadFromOrder(order);
            applyViewMode();
          } else {

            this.clientsService.getById(order.clientId).subscribe({
              next: (client) => {
                if (client) {
                  order.clientName = client.nome;
                } else {
                  order.clientName = 'Cliente #' + order.clientId;
                }
                this.loadFromOrder(order);
                applyViewMode();
              },
              error: (err) => {
                console.warn('Erro ao buscar cliente:', err);
                order.clientName = 'Cliente #' + order.clientId;
                this.loadFromOrder(order);
                applyViewMode();
              }
            });
          }
        } else {

          this.loadFromOrder(order);
          applyViewMode();
        }
      },
      error: (err) => {
        console.error('Erro ao carregar pedido:', err);
        this.router.navigate(['/app/orders']);
      }
    });
  }

  private getStockQty(cdId: number | null | undefined): number {
    if (!cdId) return 0;
    const cd = this.stockService.getByIdSync(Number(cdId));
    return Number(cd?.estoque ?? 0);
  }

  private clampQtyToStock(group: FormGroup): void {
    const cdId = Number(group.get('cdId')?.value ?? 0);
    const max = this.getStockQty(cdId);
    let qtd = Number(group.get('quantidade')?.value ?? 0);

    if (qtd > max) {
      group.get('quantidade')?.setValue(max);
      qtd = max;
    }

    if (max <= 0) {
      const errs = { ...(group.get('quantidade')?.errors ?? {}) };
      errs['estoqueInsuficiente'] = true;
      group.get('quantidade')?.setErrors(errs);
    } else {
      const errs = { ...(group.get('quantidade')?.errors ?? {}) };
      delete errs['estoqueInsuficiente'];
      group.get('quantidade')?.setErrors(Object.keys(errs).length ? errs : null);
    }
  }

  private buildItemGroup(item?: any, isReadonly: boolean = false): FormGroup {

    const group = this.fb.group({
      cdId: [{ value: item?.cdId ?? null, disabled: isReadonly }, isReadonly ? [] : Validators.required],
      titulo: [{ value: item?.titulo ?? '', disabled: isReadonly || true }], // Always readonly as it's auto-filled
      quantidade: [{ value: item?.quantidade ?? 1, disabled: isReadonly }, isReadonly ? [] : [Validators.required, Validators.min(1)]],
      valorUnitario: [{ value: item?.valorUnitario ?? 0, disabled: isReadonly || true }], // Always readonly
      subtotal: [{ value: item?.subtotal ?? 0, disabled: isReadonly || true }] // Always readonly
    });

    group.get('cdId')?.valueChanges.subscribe(id => {
      const cd = this.cds.find(x => x.id === Number(id));
      group.get('titulo')?.setValue(cd?.titulo ?? '');
      group.get('valorUnitario')?.setValue(cd?.valorVenda ?? 0);

      this.clampQtyToStock(group);
      this.recalcItem(group);
      this.recalcTotal();
    });

    group.get('quantidade')?.valueChanges.subscribe(() => {
      this.clampQtyToStock(group);
      this.recalcItem(group);
      this.recalcTotal();
    });

    return group;
  }

  private loadFromOrder(order: Order): void {
    this.form.get('clientId')?.setValue(order.clientId);

    const clientNameControl = this.form.get('clientName');
    if (clientNameControl?.disabled) {
      clientNameControl.enable({ emitEvent: false });
    }
    clientNameControl?.setValue(order.clientName || 'Cliente');
    if (this.viewMode || true) { // Sempre readonly para clientName
      clientNameControl?.disable({ emitEvent: false });
    }
    this.items.clear();
    (order.items ?? []).forEach(it => this.items.push(this.buildItemGroup(it, this.viewMode)));
    this.form.get('total')?.setValue(order.total ?? 0);
    this.form.get('desconto')?.setValue(order.desconto ?? 0);
    this.form.get('cupom')?.setValue(order.cupom ?? '');
  }

  addItem(): void {
    this.items.push(this.buildItemGroup());
  }

  removeItem(index: number): void {
    this.items.removeAt(index);
    this.recalcTotal();
  }

  private recalcItem(group: FormGroup): void {
    const qtd = Number(group.get('quantidade')?.value || 0);
    const vu = Number(group.get('valorUnitario')?.value || 0);
    group.get('subtotal')?.setValue(qtd * vu);
  }

  private recalcTotal(): void {
    const total = this.items.controls.reduce((sum, g) =>
      sum + Number(g.get('subtotal')?.value || 0), 0);
    this.form.get('total')?.setValue(total);
  }

  save(): void {
    if (this.viewMode || this.form.invalid || !this.items.length) {
      this.form.markAllAsTouched();
      return;
    }

    const excedeu = this.items.controls.some(g => {
      const cdId = Number(g.get('cdId')?.value ?? 0);
      const qtd = Number(g.get('quantidade')?.value ?? 0);
      return qtd > this.getStockQty(cdId);
    });
    if (excedeu) {
      alert('Há itens com quantidade acima do estoque.');
      return;
    }

    const clientId = Number(this.form.get('clientId')?.value);
    const client = this.clients.find(c => c.id === clientId);

    const items = this.items.controls.map(g => ({
      cdId: Number(g.get('cdId')?.value),
      titulo: String(g.get('titulo')?.value),
      quantidade: Number(g.get('quantidade')?.value),
      valorUnitario: Number(g.get('valorUnitario')?.value),
      subtotal: Number(g.get('subtotal')?.value),
    }));

    const total = Number(this.form.get('total')?.value);
    const desconto = Number(this.form.get('desconto')?.value || 0);
    const cupom = this.form.get('cupom')?.value || null;

    if (this.orderId) {

      const existing = this.orderService.getByIdSync(this.orderId);
      if (!existing) {
        alert('Pedido não encontrado');
        return;
      }
      const payload: any = {
        id: this.orderId,
        clientId,
        clientName: client?.nome || 'Cliente',
        items,
        total,
        desconto,
        cupom,
        status: existing.status,
        paymentStatus: existing.paymentStatus,
        createdAt: existing.createdAt
      };
      this.orderService.update(payload);
      this.router.navigate(['/app/orders'], { replaceUrl: true });
    } else {

      const createPayload: any = {
        clientId,
        clientName: client?.nome || 'Cliente',
        items,
        total,
        desconto,
        cupom
      };
      this.orderService.create(createPayload).subscribe({
        next: () => {
          this.router.navigate(['/app/orders'], { replaceUrl: true });
        },
        error: (err) => {
          console.error('Erro ao criar pedido:', err);
          alert('Erro ao criar pedido. Tente novamente.');
        }
      });
    }
  }

  cancel(): void {
    this.router.navigate(['/app/orders']);
  }

  getStatusClass(status: string): string {
    const statusLower = (status || '').toLowerCase().replace(/\s+/g, '-');
    if (statusLower.includes('aberto') || statusLower.includes('pendente')) return 'em-aberto';
    if (statusLower.includes('aprovada')) return 'aprovada';
    if (statusLower.includes('cancelada')) return 'cancelada';
    if (statusLower.includes('processando')) return 'processando';
    return '';
  }

  getPaymentClass(paymentStatus: string): string {
    const statusLower = (paymentStatus || '').toLowerCase().replace(/\s+/g, '-');
    if (statusLower.includes('pendente')) return 'pendente';
    if (statusLower.includes('aprovado') || statusLower.includes('pago')) return 'aprovado';
    if (statusLower.includes('cancelado')) return 'cancelado';
    return '';
  }
}
