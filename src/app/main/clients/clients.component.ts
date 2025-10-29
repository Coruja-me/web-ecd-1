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
    // Check if in profile mode (viewing own profile)
    this.isProfileMode = (this.route.snapshot.data['profileMode']
      || this.route.parent?.snapshot.data['profileMode']) || false;

    if (this.isProfileMode) {
      // In profile mode, only show current user's data
      this.loadCurrentUserProfile();
    } else {
      // Normal mode: show all clients (admin only)
      this.clientsService.clients$.subscribe(list => {
        this.clients = list || [];
        this.clientesFiltrados = [...this.clients];
      });
    }
  }

  private loadCurrentUserProfile(): void {
    // Load only current user's data
    // Since Users and Clients are separate, find by email instead of ID
    const userEmail = localStorage.getItem('userEmail');
    
    console.log('userEmail from localStorage:', userEmail);
    
    console.log('Loading profile for user email:', userEmail);
    
    if (!userEmail) {
      console.warn('User email not found');
      this.clients = [];
      this.clientesFiltrados = [];
      return;
    }
    
    // Force load from API and filter by email
    this.clientsService.getAll().subscribe({
      next: (list) => {
        console.log('All clients from API:', list);
        // Filter by email since Users and Clients are separate
        this.clients = (list || []).filter(c => c.email === userEmail);
        console.log('Filtered clients for profile:', this.clients);
        this.clientesFiltrados = [...this.clients];
        
        if (this.clients.length === 0) {
          console.warn('No client found with email:', userEmail);
        } else {
          // Store the client ID for later use
          this.currentUserId = this.clients[0].id || null;
        }
      },
      error: (err) => {
        console.error('Error loading clients:', err);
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
        next: () => console.log('Cliente excluído'),
        error: (err) => console.error('Erro ao excluir:', err)
      });
    }
  }

  pesquisar(): void {
    this.clientesFiltrados = this.clientsService.pesquisar(this.filtro);
  }
}
