import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError } from 'rxjs/operators';

export type UserRole = 'ADMIN' | 'CLIENT';
export type UserData = {
  token: string;
  role: UserRole;
  nome?: string;
  userId?: number;
  email?: string;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/auth';
  private tokenKey = 'token';
  private roleKey = 'role';
  private nomeKey = 'nome';
  private userIdKey = 'userId';
  private userEmailKey = 'userEmail';
  private currentUser: UserData | null = null;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    this.loadUserFromStorage();
  }

  /**
   * Realiza login e redireciona automaticamente conforme o role do usuário
   */
  login(email: string, senha: string) {
    return this.http.post<any>(`${this.apiUrl}/login`, { email, senha }).pipe(
      tap(res => {
        console.log('Response from login:', res);
        // Backend retorna: { token, role, nome, userId, email, message }
        const user: UserData = {
          token: res.token,
          role: res.role,
          nome: res.nome,
          userId: res.userId,
          email: res.email // Store email
        };
        
        this.setUserData(user);
        this.redirectAfterLogin(user.role);
      }),
      catchError(err => {
        console.error('Erro no login:', err);
        throw err;
      })
    );
  }


  /**
   * Redireciona após login baseado no role
   */
  private redirectAfterLogin(role: UserRole): void {
    // Todos os usuários vão para a home única após login
    this.router.navigate(['/app/home']);
  }

  /**
   * Salva dados do usuário no localStorage
   */
  private setUserData(user: UserData): void {
    localStorage.setItem(this.tokenKey, user.token);
    localStorage.setItem(this.roleKey, user.role);
    if (user.nome) {
      localStorage.setItem(this.nomeKey, user.nome);
    }
    if (user.userId) {
      localStorage.setItem(this.userIdKey, user.userId.toString());
    }
    // Store user email for client lookup
    if (user.email) {
      localStorage.setItem(this.userEmailKey, user.email);
      console.log('Email saved to localStorage:', user.email);
    } else {
      console.warn('No email found in user data');
    }
    this.currentUser = user;
  }

  /**
   * Carrega dados do usuário do localStorage
   */
  private loadUserFromStorage(): void {
    const token = localStorage.getItem(this.tokenKey);
    const role = localStorage.getItem(this.roleKey) as UserRole;
    const nome = localStorage.getItem(this.nomeKey);
    const userId = localStorage.getItem(this.userIdKey);

    if (token && role) {
      this.currentUser = { 
        token, 
        role, 
        nome: nome || undefined,
        userId: userId ? parseInt(userId) : undefined
      };
    }
  }

  /**
   * Faz logout e redireciona para login
   */
  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.roleKey);
    localStorage.removeItem(this.nomeKey);
    localStorage.removeItem(this.userIdKey);
    this.currentUser = null;
    this.router.navigate(['/login']);
  }

  /**
   * Verifica se usuário está autenticado
   */
  isLoggedIn(): boolean {
    const token = localStorage.getItem(this.tokenKey);
    return !!token && !!this.currentUser;
  }

  /**
   * Obtém o role do usuário atual
   */
  getRole(): UserRole | null {
    if (!this.isLoggedIn()) return null;
    return this.currentUser?.role || null;
  }

  /**
   * Obtém o nome do usuário atual
   */
  getNome(): string | null {
    return localStorage.getItem(this.nomeKey);
  }

  /**
   * Verifica se usuário é ADMIN
   */
  isAdmin(): boolean {
    return this.getRole() === 'ADMIN';
  }

  /**
   * Verifica se usuário é CLIENT
   */
  isClient(): boolean {
    return this.getRole() === 'CLIENT';
  }

  /**
   * Obtém token JWT
   */
  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  /**
   * Obtém o ID do usuário atual
   */
  getUserId(): number | null {
    try {
      const userIdStr = localStorage.getItem(this.userIdKey);
      if (!userIdStr) {
        console.warn('userId not found in localStorage');
        return null;
      }
      const userId = parseInt(userIdStr);
      if (isNaN(userId)) {
        console.warn('Invalid userId in localStorage:', userIdStr);
        return null;
      }
      return userId;
    } catch (error) {
      console.error('Error getting userId:', error);
      return null;
    }
  }
}
