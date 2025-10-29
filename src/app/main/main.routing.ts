import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MainComponent } from './main.component';
import { AuthGuard } from '../core/auth.guard';

/**
 * Configuração de rotas principais com proteção por role
 * 
 * Roles disponíveis:
 * - ADMIN: Acesso total ao sistema
 * - CLIENT: Acesso limitado a compras
 * 
 * Rotas protegidas por role:
 * - /app/stock -> Somente ADMIN (gerenciamento de estoque)
 * - /app/clients -> Somente ADMIN (gerenciamento de clientes)
 * - /app/orders -> Somente ADMIN (gerenciamento de pedidos)
 * - /app/cart -> ADMIN e CLIENT (carrinho de compras)
 * - /app/home -> Sem restrição (página inicial)
 */
const routes: Routes = [
  {
    path: '',
    component: MainComponent,
    children: [
      // Redireciona baseado no role do usuário
      { path: '', redirectTo: 'home', pathMatch: 'full' },
      
      // Home - acesso livre para usuários autenticados
      {
        path: 'home',
        loadChildren: () =>
          import('./home/home.module').then(m => m.HomeModule),
        data: { title: 'Início' }
      },
      
      // Clients - SOMENTE ADMIN
      {
        path: 'clients',
        loadChildren: () =>
          import('./clients/clients.module').then(m => m.ClientsModule),
        canActivate: [AuthGuard],
        data: { role: 'ADMIN', title: 'Clientes' }
      },
      
      // Stock - SOMENTE ADMIN
      {
        path: 'stock',
        loadChildren: () =>
          import('./stock/stock.module').then(m => m.StockModule),
        canActivate: [AuthGuard],
        data: { role: 'ADMIN', title: 'Estoque' }
      },
      
      // Orders - ADMIN e CLIENT podem acessar (com filtros diferentes)
      {
        path: 'orders',
        loadChildren: () =>
          import('./order/order.module').then(m => m.OrderModule),
        canActivate: [AuthGuard],
        data: { title: 'Pedidos' }
      },
      
      // Cart - ADMIN e CLIENT podem acessar
      {
        path: 'cart',
        loadChildren: () =>
          import('./cart/cart.module').then(m => m.CartModule),
        data: { title: 'Carrinho' }
      },

      // Profile - CLIENT (own profile management)
      {
        path: 'profile',
        loadChildren: () =>
          import('./clients/clients.module').then(m => m.ClientsModule),
        data: { title: 'Perfil', profileMode: true }
      },

      // Products - CLIENT (view products, add to cart only)
      {
        path: 'products',
        loadChildren: () =>
          import('./stock/stock.module').then(m => m.StockModule),
        data: { title: 'Produtos', readonly: true }
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MainRoutingModule {}
