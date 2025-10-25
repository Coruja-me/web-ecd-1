import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  email = '';
  senha = '';
  erro = '';

  constructor(private auth: AuthService, private router: Router) {}

  login(event?: Event): void {
    if (event) event.preventDefault();
    this.erro = '';

    this.auth.login(this.email, this.senha).subscribe({
      next: (res: any) => {
        console.log('Login bem-sucedido:', res);
        if (this.auth.isAdmin()) {
          this.router.navigate(['/app/home']);
        } else if (this.auth.isClient()) {
          this.router.navigate(['/app/clients']);
        } else {
          this.erro = 'Tipo de usuário inválido.';
        }
      },
      error: (err: any) => {
        console.error('Erro no login:', err);
        this.erro = err?.error?.message || 'Usuário ou senha incorretos.';
      },
    });
  }

  primeiroAcesso(): void {
    this.router.navigate(['/app/clients/create']);
  }
}
