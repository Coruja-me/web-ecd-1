import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Coupon } from '../../shared/model/sales/sales';

@Injectable({ providedIn: 'root' })
export class CouponService {
  private couponsSubject = new BehaviorSubject<Coupon[]>([]);
  public coupons$ = this.couponsSubject.asObservable();

  constructor() {
    this.initializeCoupons();
  }

  private initializeCoupons(): void {

    const defaultCoupons: Coupon[] = [
      {
        id: 'PROMO10',
        code: 'PROMO10',
        type: 'PERCENTAGE',
        value: 10,
        minValue: 50,
        maxDiscount: 20,
        validUntil: new Date('2024-12-31'),
        usedCount: 0,
        maxUses: 1000,
        isActive: true
      },
      {
        id: 'DESC20',
        code: 'DESC20',
        type: 'PERCENTAGE',
        value: 20,
        minValue: 100,
        maxDiscount: 50,
        validUntil: new Date('2024-12-31'),
        usedCount: 0,
        maxUses: 500,
        isActive: true
      },
      {
        id: 'FIXED15',
        code: 'FIXED15',
        type: 'FIXED',
        value: 15,
        minValue: 30,
        validUntil: new Date('2024-12-31'),
        usedCount: 0,
        maxUses: 200,
        isActive: true
      },
      {
        id: 'TROCA001',
        code: 'TROCA001',
        type: 'EXCHANGE',
        value: 25,
        validUntil: new Date('2024-12-31'),
        usedCount: 0,
        maxUses: 1,
        isActive: true
      },
      {
        id: 'COMPRA1',
        code: 'COMPRA1',
        type: 'PERCENTAGE',
        value: 30,
        minValue: 0,
        validUntil: new Date('2024-12-31'),
        usedCount: 0,
        maxUses: 1000,
        isActive: true
      },
      {
        id: '30FF',
        code: '30FF',
        type: 'FIXED',
        value: 30,
        minValue: 0,
        validUntil: new Date('2024-12-31'),
        usedCount: 0,
        maxUses: 1000,
        isActive: true
      }
    ];

    this.couponsSubject.next(defaultCoupons);
  }

  getAllCoupons(): Coupon[] {
    return this.couponsSubject.value;
  }

  getActiveCoupons(): Coupon[] {
    return this.couponsSubject.value.filter(c => c.isActive);
  }

  getCouponByCode(code: string): Coupon | undefined {
    return this.couponsSubject.value.find(c => 
      c.code.toUpperCase() === code.toUpperCase() && c.isActive
    );
  }

  validateCoupon(code: string, cartValue: number): { valid: boolean; coupon?: Coupon; error?: string } {
    const coupon = this.getCouponByCode(code);
    
    if (!coupon) {
      return { valid: false, error: 'Cupom não encontrado' };
    }

    if (coupon.validUntil && coupon.validUntil < new Date()) {
      return { valid: false, error: 'Cupom expirado' };
    }

    if (coupon.maxUses && coupon.usedCount && coupon.usedCount >= coupon.maxUses) {
      return { valid: false, error: 'Cupom esgotado' };
    }

    if (coupon.minValue && cartValue < coupon.minValue) {
      return { valid: false, error: `Valor mínimo do carrinho: R$ ${coupon.minValue}` };
    }

    return { valid: true, coupon };
  }

  calculateDiscount(coupon: Coupon, cartValue: number): number {
    let discount = 0;

    switch (coupon.type) {
      case 'PERCENTAGE':
        discount = cartValue * (coupon.value / 100);
        if (coupon.maxDiscount) {
          discount = Math.min(discount, coupon.maxDiscount);
        }
        break;
      case 'FIXED':
        discount = coupon.value;
        break;
      case 'EXCHANGE':
        discount = coupon.value;
        break;
    }

    return Math.min(discount, cartValue); // Não pode ser maior que o valor do carrinho
  }

  useCoupon(code: string): boolean {
    const coupon = this.getCouponByCode(code);
    if (!coupon) return false;

    const coupons = this.couponsSubject.value;
    const index = coupons.findIndex(c => c.id === coupon.id);
    
    if (index !== -1) {
      coupons[index].usedCount = (coupons[index].usedCount || 0) + 1;
      this.couponsSubject.next([...coupons]);
      return true;
    }

    return false;
  }

  createCoupon(coupon: Omit<Coupon, 'id' | 'usedCount'>): Coupon {
    const newCoupon: Coupon = {
      ...coupon,
      id: this.generateCouponId(),
      usedCount: 0
    };

    const coupons = this.couponsSubject.value;
    coupons.push(newCoupon);
    this.couponsSubject.next([...coupons]);

    return newCoupon;
  }

  private generateCouponId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    return `${timestamp}${random}`.toUpperCase();
  }

  generateExchangeCoupon(orderId: number, value: number): Coupon {
    const exchangeCoupon: Coupon = {
      id: `TROCA${orderId}`,
      code: `TROCA${orderId}`,
      type: 'EXCHANGE',
      value: value,
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 dias
      usedCount: 0,
      maxUses: 1,
      isActive: true
    };

    const coupons = this.couponsSubject.value;
    coupons.push(exchangeCoupon);
    this.couponsSubject.next([...coupons]);

    return exchangeCoupon;
  }
}

