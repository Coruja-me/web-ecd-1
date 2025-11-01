import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { Cd, StockService } from './stock.service';
import { CartService } from '../cart/cart.service';
import { faPlus, faPenToSquare, faTrash } from '@fortawesome/free-solid-svg-icons';
import { ClientService, Client } from '../clients/clients.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-stock',
  templateUrl: './stock.component.html',
  styleUrls: ['./stock.component.scss']
})
export class StockComponent implements OnInit {
  cds: Cd[] = [];
  clientes: Client[] = [];
  selectedClientId: number | null = null;
  iconAdd = faPlus;
  iconEdit = faPenToSquare;
  iconTrash = faTrash;
  isReadonly = false; // For clients viewing products
  isAdmin = false; // Track if user is admin

  constructor(
    private stockService: StockService,
    private cart: CartService,
    private router: Router,
    private clientsService: ClientService,
    private route: ActivatedRoute,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    // Check if in readonly mode (products view for clients)
    this.isReadonly = this.route.snapshot.data['readonly'] || false;
    // Check if user is admin
    this.isAdmin = this.auth.getRole() === 'ADMIN';
    
    this.reload();
    
    // Only load client selection for clients (products view), not for admin stock management
    if (this.isReadonly && !this.isAdmin) {
      // For clients viewing products, resolve Client.id by email
      const email = localStorage.getItem('userEmail');
      if (email) {
        this.clientsService.getAll().subscribe(list => {
          const client = (list || []).find(c => c.email === email);
          if (client?.id) {
            this.selectedClientId = client.id;
            this.cart.setClient(client.id);
          }
        });
      }
    } else if (this.isAdmin) {
      // Admin stock management: no client selection or cart functionality needed
      this.selectedClientId = null;
      this.clientes = [];
    }
  }
  private reload(): void {
    this.stockService.getAll().subscribe({
      next: (cds) => {
        this.cds = cds;
      },
      error: (err) => {
        console.error('Erro ao carregar produtos:', err);
        this.cds = [];
      }
    });
  }

  redirectForm(): void { this.router.navigate(['/app/stock/form']); }
  edit(cd: Cd): void { this.router.navigate(['/app/stock/form', cd.id]); }

  delete(cd: Cd): void {
    if (!cd) return;
    if (confirm(`Excluir "${cd.titulo}"?`)) {
      this.stockService.delete(cd.id);
      this.reload();
    }
  }

  onClientChange(): void {
  this.cart.setClient(this.selectedClientId);
  }

  addToCart(cd: Cd): void {
    if (!this.selectedClientId) return;
    if (!cd?.ativo || (cd.estoque ?? 0) <= 0) return;

    this.cart.addItem({
      cdId: cd.id,
      titulo: cd.titulo,
      valorUnitario: cd.valorVenda,
      quantidade: 1,
      clientId: this.selectedClientId!
    });
  }
}
