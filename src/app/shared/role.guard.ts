import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {

  constructor(private auth: AuthService, private router: Router) {}

  canActivate(): boolean {
    const role = this.auth.getRole(); // ✅ método existente no seu service

    if (role === 'ADMIN' || role === 'CLIENT') {
      return true;
    } else {
      this.router.navigate(['/login']);
      return false;
    }
  }
}
