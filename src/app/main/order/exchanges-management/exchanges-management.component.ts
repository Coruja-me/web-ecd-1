import { Component, OnInit } from '@angular/core';
import { ExchangeService } from '../../sales/exchange.service';
import { ReturnService } from '../../sales/return.service';
import { Exchange } from '../../../shared/model/sales/exchange';
import { Return } from '../../../shared/model/sales/return';
import { CouponService } from '../../sales/coupon.service';

@Component({
  selector: 'app-exchanges-management',
  templateUrl: './exchanges-management.component.html',
  styleUrls: ['./exchanges-management.component.scss']
})
export class ExchangesManagementComponent implements OnInit {
  exchanges: Exchange[] = [];
  returns: Return[] = [];
  activeTab: 'exchanges' | 'returns' = 'exchanges';
  selectedExchange?: Exchange;
  selectedReturn?: Return;
  isLoading = false;
  approvalObservations = '';

  constructor(
    private exchangeService: ExchangeService,
    private returnService: ReturnService,
    private couponService: CouponService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading = true;

    this.exchangeService.getAll().subscribe({
      next: (exchanges) => {
        this.exchanges = exchanges;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erro ao carregar trocas:', err);
        this.isLoading = false;
      }
    });

    this.returnService.getAll().subscribe({
      next: (returns) => {
        this.returns = returns;
      },
      error: (err) => {
        console.error('Erro ao carregar devoluções:', err);
      }
    });
  }

  setActiveTab(tab: 'exchanges' | 'returns'): void {
    this.activeTab = tab;
    this.selectedExchange = undefined;
    this.selectedReturn = undefined;
    this.approvalObservations = '';
  }

  viewDetails(exchange: Exchange): void {
    this.selectedExchange = exchange;
    this.selectedReturn = undefined;
  }

  viewReturnDetails(returnRequest: Return): void {
    this.selectedReturn = returnRequest;
    this.selectedExchange = undefined;
  }

  approveExchange(id: number): void {
    if (!confirm('Deseja aprovar esta solicitação de troca? Um cupom será gerado automaticamente.')) {
      return;
    }

    this.isLoading = true;
    this.exchangeService.approve(id, this.approvalObservations).subscribe({
      next: (exchange) => {
        // Gerar cupom de troca - calcular valor baseado nos itens
        let orderTotal = 0;
        if (exchange.items && exchange.items.length > 0) {
          // Tentar obter valor do pedido ou calcular dos itens
          if (exchange.order?.total) {
            orderTotal = exchange.order.total;
          } else {
            // Calcular valor aproximado baseado nos itens
            orderTotal = exchange.items.reduce((sum, item) => {
              return sum + ((item.orderItem?.valorUnitario || 0) * item.quantidade);
            }, 0);
          }
        }
        
        const coupon = this.couponService.generateExchangeCoupon(exchange.id, orderTotal);
        
        alert(`Troca aprovada! Cupom gerado: ${coupon.code}`);
        this.loadData();
        this.selectedExchange = undefined;
        this.approvalObservations = '';
      },
      error: (err) => {
        console.error('Erro ao aprovar troca:', err);
        alert('Erro ao aprovar troca. Tente novamente.');
        this.isLoading = false;
      }
    });
  }

  rejectExchange(id: number): void {
    if (!confirm('Deseja negar esta solicitação de troca?')) {
      return;
    }

    this.isLoading = true;
    this.exchangeService.reject(id, this.approvalObservations).subscribe({
      next: () => {
        alert('Troca negada com sucesso');
        this.loadData();
        this.selectedExchange = undefined;
        this.approvalObservations = '';
      },
      error: (err) => {
        console.error('Erro ao negar troca:', err);
        alert('Erro ao negar troca. Tente novamente.');
        this.isLoading = false;
      }
    });
  }

  approveReturn(id: number): void {
    if (!confirm('Deseja aprovar esta solicitação de devolução?')) {
      return;
    }

    this.isLoading = true;
    this.returnService.approve(id, this.approvalObservations).subscribe({
      next: () => {
        alert('Devolução aprovada com sucesso');
        this.loadData();
        this.selectedReturn = undefined;
        this.approvalObservations = '';
      },
      error: (err) => {
        console.error('Erro ao aprovar devolução:', err);
        alert('Erro ao aprovar devolução. Tente novamente.');
        this.isLoading = false;
      }
    });
  }

  rejectReturn(id: number): void {
    if (!confirm('Deseja negar esta solicitação de devolução?')) {
      return;
    }

    this.isLoading = true;
    this.returnService.reject(id, this.approvalObservations).subscribe({
      next: () => {
        alert('Devolução negada com sucesso');
        this.loadData();
        this.selectedReturn = undefined;
        this.approvalObservations = '';
      },
      error: (err) => {
        console.error('Erro ao negar devolução:', err);
        alert('Erro ao negar devolução. Tente novamente.');
        this.isLoading = false;
      }
    });
  }

  confirmReceived(id: number): void {
    if (!confirm('Deseja confirmar o recebimento dos produtos devolvidos?')) {
      return;
    }

    this.isLoading = true;
    this.returnService.confirmReceived(id).subscribe({
      next: () => {
        alert('Recebimento confirmado! O estoque foi atualizado.');
        this.loadData();
        this.selectedReturn = undefined;
      },
      error: (err) => {
        console.error('Erro ao confirmar recebimento:', err);
        alert('Erro ao confirmar recebimento. Tente novamente.');
        this.isLoading = false;
      }
    });
  }

  getStatusClass(status: string): string {
    const statusMap: Record<string, string> = {
      'PENDENTE': 'status-pending',
      'APROVADA': 'status-approved',
      'NEGADA': 'status-rejected',
      'RECEBIDA': 'status-received',
      'CONCLUIDA': 'status-completed',
      'CANCELADA': 'status-cancelled'
    };
    return statusMap[status] || '';
  }
}

