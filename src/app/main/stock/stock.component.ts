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
    
    this.reload();
    
    if (!this.isReadonly) {
      // Only load client selection for admin stock management
      this.clientsService.clients$.subscribe(list => {
        this.clientes = (list || []).filter(c => c.ativo !== false);
      });
      const st = this.cart.get();
      this.selectedClientId = st.clientId ?? null;
    } else {
      // For clients, resolve Client.id by email (User.id != Client.id)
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
    }
  }
  private reload(): void {
    this.cds = this.stockService.getAll();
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
