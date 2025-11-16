import { Component, OnInit } from '@angular/core';
import { AnalysisService, ProductSales, CategorySales, SalesSummary } from './analysis.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ChartConfiguration, ChartData, ChartType } from 'chart.js';

@Component({
  selector: 'app-analysis',
  templateUrl: './analysis.component.html',
  styleUrls: ['./analysis.component.scss']
})
export class AnalysisComponent implements OnInit {
  dateForm!: FormGroup;
  productsData: ProductSales[] = [];
  categoriesData: CategorySales[] = [];
  summaryData: SalesSummary | null = null;
  loading = false;
  error: string | null = null;
  activeTab: 'summary' | 'products' | 'categories' = 'summary';
  currentPeriod: { startDate: string; endDate: string } | null = null;
  formInitialized = false;

  public chartType: ChartType = 'line';
  public chartData: ChartData<'line'> = {
    labels: [],
    datasets: []
  };
  public chartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top'
      },
      tooltip: {
        enabled: true
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            return value;
          }
        }
      }
    }
  };
  
  constructor(
    private analysisService: AnalysisService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    this.dateForm = this.fb.group({
      startDate: [this.formatDate(startDate), Validators.required],
      endDate: [this.formatDate(endDate), Validators.required]
    });

    this.formInitialized = true;
    this.loadData();
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  loadData(): void {
    if (this.dateForm.invalid) {
      return;
    }

    const { startDate, endDate } = this.dateForm.value;
    this.currentPeriod = { startDate, endDate };
    this.loading = true;
    this.error = null;

    this.analysisService.getSalesSummary(startDate, endDate).subscribe({
      next: (data) => {
        this.summaryData = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = err.error?.message || 'Erro ao carregar resumo de vendas. Verifique se o backend está rodando.';
        this.loading = false;
      }
    });

    if (this.activeTab === 'products') {
      this.loadProducts();
    }

    if (this.activeTab === 'categories') {
      this.loadCategories();
    }
  }

  loadProducts(): void {
    if (this.dateForm.invalid) {
      return;
    }

    const { startDate, endDate } = this.dateForm.value;
    this.loading = true;

    this.analysisService.compareProductsByDateRange(startDate, endDate).subscribe({
      next: (data) => {
        this.productsData = data.products;
        this.currentPeriod = data.period;
        this.updateChartFromProducts();
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Erro ao carregar análise de produtos';
        this.loading = false;
      }
    });
  }

  loadCategories(): void {
    if (this.dateForm.invalid) {
      return;
    }

    const { startDate, endDate } = this.dateForm.value;
    this.loading = true;

    this.analysisService.compareCategoriesByDateRange(startDate, endDate).subscribe({
      next: (data) => {
        this.categoriesData = data.categories;
        this.currentPeriod = data.period;
        this.updateChartFromCategories();
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Erro ao carregar análise de categorias';
        this.loading = false;
      }
    });
  }

  setActiveTab(tab: 'summary' | 'products' | 'categories'): void {
    this.activeTab = tab;
    
    if (tab === 'products' && this.productsData.length === 0) {
      this.loadProducts();
    } else if (tab === 'categories' && this.categoriesData.length === 0) {
      this.loadCategories();
    }
  }

  onDateChange(): void {
    this.loadData();
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('pt-BR').format(value);
  }

  updateChartFromProducts(): void {
    if (this.productsData.length === 0) {
      this.chartData = { labels: [], datasets: [] };
      return;
    }

    const topProducts = this.productsData.slice(0, 5);
    const colors = [
      { border: '#667eea', background: 'rgba(102, 126, 234, 0.1)' },
      { border: '#f093fb', background: 'rgba(240, 147, 251, 0.1)' },
      { border: '#4facfe', background: 'rgba(79, 172, 254, 0.1)' },
      { border: '#43e97b', background: 'rgba(67, 233, 123, 0.1)' },
      { border: '#fa709a', background: 'rgba(250, 112, 154, 0.1)' }
    ];

    const dataset = {
      label: 'Quantidade Vendida',
      data: topProducts.map(p => p.quantidadeVendida),
      borderColor: colors[0].border,
      backgroundColor: colors[0].background,
      tension: 0.4,
      fill: false,
      pointRadius: 6,
      pointHoverRadius: 8
    };

    const labels = topProducts.map(p => p.titulo);

    this.chartData = {
      labels: labels,
      datasets: [dataset]
    };
  }

  updateChartFromCategories(): void {
    if (this.categoriesData.length === 0) {
      this.chartData = { labels: [], datasets: [] };
      return;
    }

    const colors = [
      { border: '#667eea', background: 'rgba(102, 126, 234, 0.1)' },
      { border: '#f093fb', background: 'rgba(240, 147, 251, 0.1)' },
      { border: '#4facfe', background: 'rgba(79, 172, 254, 0.1)' },
      { border: '#43e97b', background: 'rgba(67, 233, 123, 0.1)' },
      { border: '#fa709a', background: 'rgba(250, 112, 154, 0.1)' }
    ];

    const dataset = {
      label: 'Valor Total por Categoria',
      data: this.categoriesData.map(cat => cat.valorTotal),
      borderColor: colors[0].border,
      backgroundColor: colors[0].background,
      tension: 0.4,
      fill: false,
      pointRadius: 6,
      pointHoverRadius: 8
    };

    const labels = this.categoriesData.map(cat => cat.categoria);

    this.chartData = {
      labels: labels,
      datasets: [dataset]
    };
  }
}

