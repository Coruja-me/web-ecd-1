import { Component, OnInit } from '@angular/core';
import { AnalysisService, ProductSales, CategorySales, SalesSummary } from './analysis.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-analysis',
  templateUrl: './analysis.component.html',
  styleUrls: ['./analysis.component.scss']
})
export class AnalysisComponent implements OnInit {
  dateForm!: FormGroup;
  
  // Dados
  productsData: ProductSales[] = [];
  categoriesData: CategorySales[] = [];
  summaryData: SalesSummary | null = null;
  
  // Estados
  loading = false;
  error: string | null = null;
  activeTab: 'summary' | 'products' | 'categories' = 'summary';
  
  // Período atual
  currentPeriod: { startDate: string; endDate: string } | null = null;
  
  // Flag para verificar se o formulário foi inicializado
  formInitialized = false;
  
  constructor(
    private analysisService: AnalysisService,
    private fb: FormBuilder
  ) {}

  ngOnInit(): void {
    // Inicializar formulário com período padrão (últimos 30 dias)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    this.dateForm = this.fb.group({
      startDate: [this.formatDate(startDate), Validators.required],
      endDate: [this.formatDate(endDate), Validators.required]
    });

    this.formInitialized = true;

    // Carregar dados iniciais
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
      console.warn('Formulário inválido:', this.dateForm.errors);
      return;
    }

    const { startDate, endDate } = this.dateForm.value;
    this.currentPeriod = { startDate, endDate };
    this.loading = true;
    this.error = null;

    console.log('Carregando dados para período:', { startDate, endDate });

    // Carregar resumo
    this.analysisService.getSalesSummary(startDate, endDate).subscribe({
      next: (data) => {
        console.log('Dados do resumo recebidos:', data);
        this.summaryData = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Erro ao carregar resumo:', err);
        this.error = err.error?.message || 'Erro ao carregar resumo de vendas. Verifique se o backend está rodando.';
        this.loading = false;
      }
    });

    // Carregar produtos se estiver na aba de produtos
    if (this.activeTab === 'products') {
      this.loadProducts();
    }

    // Carregar categorias se estiver na aba de categorias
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
        this.loading = false;
      },
      error: (err) => {
        console.error('Erro ao carregar produtos:', err);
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
        this.loading = false;
      },
      error: (err) => {
        console.error('Erro ao carregar categorias:', err);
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
    // Recarregar dados quando as datas mudarem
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
}

