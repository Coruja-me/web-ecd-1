import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { faCompactDisc } from '@fortawesome/free-solid-svg-icons';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent {
  faCompactDisc = faCompactDisc;

  navFields = [
    { label: 'Início', url: '/app/home' },
    { label: 'Clientes', url: '/app/clients' },
    { label: 'Estoque', url: '/app/stock' },
    { label: 'Pedidos', url: '/app/orders' },
    { label: 'Carrinho', url: '/app/cart' },
  ];

  constructor(private router: Router) {}

  goTo(url: string) {
    this.router.navigate([url]);
  }
}
