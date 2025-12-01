import { Component, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { AuthService } from "../core/auth.service";
import { lastValueFrom } from "rxjs";

@Component({
  selector: "app-login",
  templateUrl: "./login.component.html",
  styleUrls: ["./login.component.scss"]
})
export class LoginComponent implements OnInit {
  email = "";
  senha = "";
  erro = "";
  loading = false;

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.redirectByRole();
    }
  }

  async login(): Promise<void> {
    this.erro = "";
    this.loading = true;

    if (!this.email || !this.senha) {
      this.erro = "Preencha todos os campos.";
      this.loading = false;
      return;
    }

    try {
      const response = await lastValueFrom(this.auth.login(this.email, this.senha));
      if (response) {
        // Login bem-sucedido, redirecionar com base na função
        this.redirectByRole();
      }
    } catch (error) {
      const err: any = error;

      this.erro = err?.error?.message || err?.message || "Usuário ou senha incorretos.";
    }finally {
      this.loading = false;
    }
  }

  private redirectByRole(): void {
    void this.router.navigate(["/app/home"]);
  }


  handleFirstAccess(): void {
    void this.router.navigate(["/register/create"]);
  }
}
