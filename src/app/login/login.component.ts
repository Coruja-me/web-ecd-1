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
        if (this.auth.isAdmin()) {
          // ADMIN acessa o painel de controle
          this.router.navigate(['/app/home']);
        } else if (this.auth.isClient()) {
          // CLIENT acessa sua área de pedidos
          this.router.navigate(['/app/orders']);
        } else {
          this.erro = 'Tipo de usuário inválido.';
        }
      },
      error: (err: any) => {
        this.erro = err?.error?.message || 'Usuário ou senha incorretos.';
      },
    });
  }

  primeiroAcesso(): void {
    // Redireciona para o formulário de cadastro público (sem autenticação)
    this.router.navigate(['/register/create']);
  }
}
