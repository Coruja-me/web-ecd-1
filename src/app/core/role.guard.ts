import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  /**
   * DEPRECATED: Use AuthGuard com data.role
   * Mantido para compatibilidade
   */
  canActivate(route: ActivatedRouteSnapshot): boolean {
    const requiredRole = route.data?.['role'];
    
    if (!requiredRole) {
      return true; // Não requer role específico
    }

    const userRole = this.auth.getRole();

    if (userRole !== requiredRole) {
      // Redireciona para home
      this.router.navigate(['/app/home']);
      return false;
    }

    return true;
  }
}