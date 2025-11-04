import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

export interface CartItem {
  cdId: number;
  titulo: string;
  valorUnitario: number;
  quantidade: number;
  clientId?: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private apiUrl = 'http://localhost:3000/api/cart';
  private itemsSubject = new BehaviorSubject<CartItem[]>([]);
  items$ = this.itemsSubject.asObservable();

  private selectedClientIdSubject = new BehaviorSubject<number | null>(null);
  selectedClientId$ = this.selectedClientIdSubject.asObservable();

  private currentCoupon: string | null = null;
  private currentDiscount: number = 0;

  constructor(private http: HttpClient) {}

  get items(): CartItem[] {
    return this.itemsSubject.value;
  }

  get selectedClientId(): number | null {
    return this.selectedClientIdSubject.value;
  }

  setClient(id: number | null) {
    this.selectedClientIdSubject.next(id);
    if (id) {

      const updated = this.items.map(i =>
        i.clientId ? i : { ...i, clientId: id }
      );
      this.itemsSubject.next(updated);
    }
  }

  get() {
    const clientId = this.selectedClientId;
    const items = clientId
      ? this.items.filter((i) => i.clientId === clientId)
      : [];

    const subtotal = items.reduce((s, i) => s + i.valorUnitario * i.quantidade, 0);
    const desconto = this.currentDiscount;
    const frete = 0;
    const cupom = this.currentCoupon;

    const totalComDesconto = subtotal - desconto + frete;

    return {
      clientId,
      items,
      subtotal,
      desconto,
      frete,
      cupom,
      totalComDesconto
    };
  }

  addItem(item: {
    cdId: number;
    titulo: string;
    valorUnitario: number;
    quantidade: number;
    clientId?: number;
  }) {
    const clientId = item.clientId ?? this.selectedClientId;
    if (!clientId) return;

    const newItem: CartItem = { ...item, clientId };
    const list = [...this.items];
    const idx = list.findIndex(
      (i) => i.cdId === newItem.cdId && i.clientId === clientId
    );
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        quantidade: list[idx].quantidade + newItem.quantidade,
      };
    } else {
      list.push(newItem);
    }
    this.itemsSubject.next(list);
  }

  updateQty(cdId: number, qty: number, clientId?: number | null) {
    const cid = clientId ?? this.selectedClientId;
    const list = this.items.map((i) =>
      i.cdId === cdId && i.clientId === cid ? { ...i, quantidade: qty } : i
    );
    this.itemsSubject.next(list);
  }

  remove(cdId: number, clientId?: number | null) {
    const cid = clientId ?? this.selectedClientId;
    this.itemsSubject.next(
      this.items.filter((i) => !(i.cdId === cdId && i.clientId === cid))
    );
  }

  clearForClient(clientId?: number | null) {
    const cid = clientId ?? this.selectedClientId;
    this.itemsSubject.next(this.items.filter((i) => i.clientId !== cid));
  }

  clearAll() {
    this.itemsSubject.next([]);
    this.currentCoupon = null;
    this.currentDiscount = 0;
  }

  applyCoupon(code: string) {
    const state = this.get();
    const subtotal = state.subtotal;

    let desconto = 0;
    const codeUpper = code.toUpperCase();

    if (code === '10') desconto = subtotal * 0.10;
    if (code === '20') desconto = subtotal * 0.20;
    if (codeUpper === 'DESC10') desconto = 10;
    if (codeUpper === 'COMPRA1') desconto = subtotal * 0.30; // 30% de desconto
    if (codeUpper === '30FF') desconto = 30; // R$ 30,00 fixo

    this.currentCoupon = code;
    this.currentDiscount = desconto;

    return this.get();
  }

  // Carregar itens do carrinho do banco de dados
  loadFromDatabase(clientId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}?clientId=${clientId}`).pipe(
      tap((response) => {
        if (response.items && response.items.length > 0) {
          // Adicionar itens do banco ao CartService
          const items: CartItem[] = response.items.map((item: any) => ({
            cdId: item.cdId || item.productId,
            titulo: item.titulo,
            valorUnitario: item.valorUnitario,
            quantidade: item.quantidade,
            clientId: item.clientId
          }));
          
          // Mesclar com itens existentes (evitar duplicatas)
          const existingItems = this.items.filter(i => i.clientId === clientId);
          const mergedItems = [...existingItems];
          
          items.forEach((newItem) => {
            const existingIndex = mergedItems.findIndex(
              i => i.cdId === newItem.cdId && i.clientId === clientId
            );
            if (existingIndex >= 0) {
              // Se já existe, manter a quantidade maior (pode ter sido atualizada localmente)
              mergedItems[existingIndex] = {
                ...mergedItems[existingIndex],
                quantidade: Math.max(mergedItems[existingIndex].quantidade, newItem.quantidade)
              };
            } else {
              mergedItems.push(newItem);
            }
          });
          
          // Manter itens de outros clientes
          const otherClientItems = this.items.filter(i => i.clientId !== clientId);
          this.itemsSubject.next([...otherClientItems, ...mergedItems]);
        }
      })
    );
  }
}
