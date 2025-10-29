import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { faCompactDisc, faSignOutAlt, faUser } from '@fortawesome/free-solid-svg-icons';
import { AuthService, UserRole } from '../../core/auth.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {
  faCompactDisc = faCompactDisc;
  faSignOutAlt = faSignOutAlt;
  faUser = faUser;

  userRole: UserRole | null = null;
  userName: string | null = null;

  // Navegação baseada no role
  get navFields() {
    if (this.userRole === 'ADMIN') {
      // Admin: Acesso completo
      return [
        { label: 'Início', url: '/app/home' },
        { label: 'Clientes', url: '/app/clients' },
        { label: 'Estoque', url: '/app/stock' },
        { label: 'Pedidos', url: '/app/orders' },
      ];
    } else if (this.userRole === 'CLIENT') {
      // Cliente: Perfil, Produtos (view-only), Pedidos próprios, Carrinho
      return [
        { label: 'Início', url: '/app/home' },
        { label: 'Perfil', url: '/app/profile' },
        { label: 'Produtos', url: '/app/products' },
        { label: 'Pedidos', url: '/app/orders' },
        { label: 'Carrinho', url: '/app/cart' },
      ];
    } else {
      // Fallback
      return [
        { label: 'Início', url: '/app/home' },
      ];
    }
  }

  constructor(
    private router: Router,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.userRole = this.auth.getRole();
    this.userName = this.auth.getNome();
  }

  goTo(url: string) {
    this.router.navigate([url]);
  }

  logout(): void {
    this.auth.logout();
  }

  getRoleLabel(): string {
    return this.userRole === 'ADMIN' ? 'Administrador' : 'Cliente';
  }
}
