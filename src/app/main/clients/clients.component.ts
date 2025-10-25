import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ClientService, Client } from './clients.service';

@Component({
  selector: 'app-clients',
  templateUrl: './clients.component.html',
  styleUrls: ['./clients.component.scss'],
})
export class ClientsComponent implements OnInit {
  clients: Client[] = [];
  clientesFiltrados: Client[] = [];
  filtro = '';

  constructor(
    private clientsService: ClientService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.clientsService.clients$.subscribe(list => {
      this.clients = list || [];
      this.clientesFiltrados = [...this.clients];
    });
  }

  reload(): void {
    this.clientsService.refresh();
  }

  create(): void {
    this.router.navigate(['/app/clients/create']);
  }

  edit(id: number): void {
    this.router.navigate(['/app/clients/edit', id]);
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
