import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { ClientService, Client } from './clients.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-clients',
  templateUrl: './clients.component.html',
  styleUrls: ['./clients.component.scss'],
})
export class ClientsComponent implements OnInit {
  clients: Client[] = [];
  clientesFiltrados: Client[] = [];
  filtro = '';
  isProfileMode = false;
  currentUserId: number | null = null;

  constructor(
    private clientsService: ClientService,
    private router: Router,
    private route: ActivatedRoute,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.isProfileMode = (this.route.snapshot.data['profileMode']
      || this.route.parent?.snapshot.data['profileMode']) || false;

    if (this.isProfileMode) {

      this.loadCurrentUserProfile();
    } else {

      this.clientsService.clients$.subscribe(list => {
        this.clients = list || [];
        this.clientesFiltrados = [...this.clients];
        // Se houver filtro ativo, reaplicar
        if (this.filtro) {
          this.pesquisar();
        }
      });
    }
  }

  private loadCurrentUserProfile(): void {

    let clientId = this.auth.getClientId();

    if (!clientId) {
      clientId = this.auth.getUserId();
    }
    
    if (!clientId) {
      console.warn('No clientId or userId found in auth service');
      this.clients = [];
      this.clientesFiltrados = [];
      return;
    }
    
    console.log('Loading profile for client ID:', clientId);

    this.clientsService.getById(clientId).subscribe({
      next: (client) => {
        if (client) {
          this.clients = [client];
          this.clientesFiltrados = [client];
          this.currentUserId = client.id || null;
          console.log('Profile loaded successfully:', client);
        } else {
          console.warn('No client found with ID:', clientId);
          this.clients = [];
          this.clientesFiltrados = [];
        }
      },
      error: (err) => {
        console.error('Error loading client profile:', err);
        this.clients = [];
        this.clientesFiltrados = [];
      }
    });
  }

  reload(): void {
    this.clientsService.refresh();
  }

  create(): void {
    this.router.navigate(['/app/clients/create']);
  }

  edit(id: number): void {
    if (this.isProfileMode) {
      this.router.navigate(['edit', id], { relativeTo: this.route });
    } else {
    this.router.navigate(['/app/clients/edit', id]);
    }
  }

  delete(id: number): void {
    if (!id) return;
    if (confirm('Excluir este cliente?')) {
      this.clientsService.delete(id).subscribe({
        next: () => {
          // Recarregar a lista para atualizar a tela
          this.clientsService.refresh();
        },
        error: (err) => {
          console.error('Erro ao excluir:', err);
          alert('Erro ao excluir cliente. Tente novamente.');
        }
      });
    }
  }

  pesquisar(): void {
    this.clientesFiltrados = this.clientsService.pesquisar(this.filtro);
  }
}
