import { Component, OnInit } from '@angular/core';
import { AuthService, UserRole } from '../../core/auth.service';
import { AnalysisService } from '../analysis/analysis.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  userName: string | null = null;
  userRole: UserRole | null = null;

  vendasOntem: number = 0;
  loadingVendas = false;

  constructor(
    private auth: AuthService,
    private analysisService: AnalysisService
  ) {}

  ngOnInit(): void {
    this.userName = this.auth.getNome();
    this.userRole = this.auth.getRole();

    if (this.userRole === 'ADMIN') {
      this.loadVendasOntem();
    }
  }

  private loadVendasOntem(): void {
    this.loadingVendas = true;
    
    // Calcular data de ontem (dia anterior completo)
    const hoje = new Date();
    const ontem = new Date(hoje);
    ontem.setDate(ontem.getDate() - 1);
    ontem.setHours(0, 0, 0, 0); // Início do dia de ontem
    
    const startDate = this.formatDate(ontem);
    const endDate = this.formatDate(ontem);

    this.analysisService.getSalesSummary(startDate, endDate).subscribe({
      next: (data) => {
        this.vendasOntem = data.summary?.totalRevenue || 0;
        this.loadingVendas = false;
      },
      error: (err) => {
        console.error('Erro ao carregar vendas de ontem:', err);
        this.vendasOntem = 0;
        this.loadingVendas = false;
      }
    });
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  }
}
