import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { faCompactDisc } from '@fortawesome/free-solid-svg-icons';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent {
  faCompactDisc = faCompactDisc;

  navFields = [
    { label: 'Início',   url: '/home' },
    { label: 'Clientes', url: '/clients' },
    { label: 'Estoque',  url: '/stock' },
    { label: 'Pedidos',  url: '/orders' },
    { label: 'Carrinho', url: '/cart' },
  ];

  constructor(public auth: AuthService, private router: Router) {}

  goTo(url: string) {
    this.router.navigateByUrl(url);
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/home']);
  }

  // ✅ Getter que permite usar "role" direto no HTML
  get role(): string | null {
    return this.auth.getRole();
  }
}
