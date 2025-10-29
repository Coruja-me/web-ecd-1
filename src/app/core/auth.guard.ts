import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  /**
   * Protege rotas verificando autenticação e role (se necessário)
   * 
   * Role esperado deve ser passado no data da rota:
   * { path: 'orders', component: XComponent, data: { role: 'ADMIN' } }
   */
  canActivate(route: ActivatedRouteSnapshot): boolean {
    // Verifica se está autenticado
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return false;
    }

    // Se rota requer role específico, verifica
    const requiredRole = route.data?.['role'];
    if (requiredRole) {
      const userRole = this.auth.getRole();
      
      if (userRole !== requiredRole) {
        // Redireciona para página inicial do usuário
        this.redirectToUserHome();
        return false;
      }
    }

    return true;
  }

  /**
   * Redireciona para página inicial baseado no role do usuário
   */
  private redirectToUserHome(): void {
    const role = this.auth.getRole();
    
    if (role === 'ADMIN' || role === 'CLIENT') {
      this.router.navigate(['/app/home']);
    } else {
      this.router.navigate(['/login']);
    }
  }
}
