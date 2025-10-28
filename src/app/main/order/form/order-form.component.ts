import { Component, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientService, Client } from '../../clients/clients.service';
import { StockService, Cd } from '../../stock/stock.service';
import { OrderService, Order } from '../order.service';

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

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private clientsService: ClientService,
    public stockService: StockService,
    private orderService: OrderService
  ) {}

  ngOnInit(): void {
    console.log('OrderFormComponent.ngOnInit iniciado');
    this.form = this.fb.group({
      clientId: [null, Validators.required],
      clientName: [{ value: '', disabled: true }],
      items: this.fb.array([]),
      total: [{ value: 0, disabled: true }],
      desconto: [{ value: 0, disabled: true }],
      cupom: [{ value: '', disabled: true }]
    });

    this.clientsService.getAll().subscribe(list => {
      this.clients = list;

      this.form.get('clientId')?.valueChanges.subscribe(id => {
        const c = this.clients.find(cl => cl.id === Number(id));
        this.form.get('clientName')?.setValue(c ? c.nome : '');
      });
    });

    this.cds = this.stockService.getAll();
    this.viewMode = this.route.snapshot.data['viewMode'] === true;
    console.log('OrderFormComponent.viewMode:', this.viewMode);

    const idParam = this.route.snapshot.paramMap.get('id');
    console.log('OrderFormComponent.idParam:', idParam);
    if (idParam) {
      this.orderId = Number(idParam);
      const order = this.orderService.getById(this.orderId);
      console.log('OrderFormComponent.order encontrado:', order);
      if (!order) {
        console.log('OrderFormComponent: pedido não encontrado, redirecionando');
        this.router.navigate(['/app/order']);
        return;
      }
      this.order = order;
      this.loadFromOrder(order);
      if (this.viewMode) this.form.disable();
    } else {
      this.addItem();
      this.recalcTotal();
    }
  }

  private getStockQty(cdId: number | null | undefined): number {
    if (!cdId) return 0;
    const cd = this.stockService.getById(Number(cdId));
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

  private buildItemGroup(item?: any): FormGroup {
    const group = this.fb.group({
      cdId: [item?.cdId ?? null, Validators.required],
      titulo: [{ value: item?.titulo ?? '', disabled: true }],
      quantidade: [item?.quantidade ?? 1, [Validators.required, Validators.min(1)]],
      valorUnitario: [{ value: item?.valorUnitario ?? 0, disabled: true }],
      subtotal: [{ value: item?.subtotal ?? 0, disabled: true }]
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
    this.form.get('clientName')?.setValue(order.clientName);
    this.items.clear();
    (order.items ?? []).forEach(it => this.items.push(this.buildItemGroup(it)));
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
      const existing = this.orderService.getById(this.orderId)!;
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
    } else {
      const createPayload: any = {
        clientId,
        clientName: client?.nome || 'Cliente',
        items,
        total,
        desconto,
        cupom
      };
      this.orderService.create(createPayload);
    }

    this.router.navigate(['/app/order'], { replaceUrl: true });
  }

  cancel(): void {
    this.router.navigate(['/app/order']);
  }
}
