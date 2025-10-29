import { Component, OnInit } from '@angular/core';
import { AuthService, UserRole } from '../../core/auth.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  userName: string | null = null;
  userRole: UserRole | null = null;
  
  // Estatísticas (pode ser populado via API futuramente)
  totalClientes = 0;
  totalProdutos = 0;
  totalPedidos = 0;

  constructor(private auth: AuthService) {}

  ngOnInit(): void {
    this.userName = this.auth.getNome();
    this.userRole = this.auth.getRole();
    
    // TODO: Carregar estatísticas da API
    // this.loadStats();
  }

  private loadStats(): void {
    // Implementar chamadas à API para carregar estatísticas
    // Exemplo:
    // this.api.getTotalClientes().subscribe(count => this.totalClientes = count);
  }
}
