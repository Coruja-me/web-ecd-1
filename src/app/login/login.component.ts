import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../shared/auth.service';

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

  login(event?: Event) {
    if (event) event.preventDefault();
    this.erro = '';

    this.auth.login(this.email, this.senha).subscribe({
      next: (res) => {
        console.log('Login bem-sucedido:', res);

        if (this.auth.isAdmin()) {
          this.router.navigate(['/adm']);
        } else if (this.auth.isClient()) {
          this.router.navigate(['/clients']);
        } else {
          this.erro = 'Tipo de usuário inválido.';
        }
      },
      error: (err) => {
        console.error('Erro no login:', err);
        this.erro = err?.error?.message || 'Erro ao fazer login.';
      }
    });
  }

  PrimeiroAcesso() {
    this.router.navigate(['/clients/create']);
  }
}
