import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

export type UserRole = 'ADMIN' | 'CLIENT';
export type UserData = {
  token: string;
  role: UserRole;
  nome?: string;
  userId?: number;
  clientId?: number;
  email?: string;
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/auth';
  private tokenKey = 'token';
  private roleKey = 'role';
  private nomeKey = 'nome';
  private userIdKey = 'userId';
  private clientIdKey = 'clientId';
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
        // Backend retorna: { token, role, nome, userId, clientId, email, message }
        const user: UserData = {
          token: res.token,
          role: res.role,
          nome: res.nome,
          userId: res.userId || null,
          clientId: res.clientId || null, // Agora salva o clientId do backend
          email: res.email
        };
        console.log('Setting user data:', user); // DEBUG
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
    console.log('Setting user data with:', JSON.stringify(user, null, 2)); // DEBUG
    localStorage.setItem(this.tokenKey, user.token);
    localStorage.setItem(this.roleKey, user.role);
    if (user.nome) {
      localStorage.setItem(this.nomeKey, user.nome);
    }
    if (user.userId !== undefined && user.userId !== null) {
      console.log('Storing userId:', user.userId, 'type:', typeof user.userId); // DEBUG
      localStorage.setItem(this.userIdKey, user.userId.toString());
      const stored = localStorage.getItem(this.userIdKey);
      console.log('Verified userId in localStorage:', stored); // DEBUG
    } else {
      console.warn('No userId found in user data:', user);
    }
    // IMPORTANTE: Salvar clientId quando disponível (para role CLIENT)
    if (user.clientId !== undefined && user.clientId !== null) {
      console.log('Storing clientId:', user.clientId, 'type:', typeof user.clientId); // DEBUG
      localStorage.setItem(this.clientIdKey, user.clientId.toString());
      console.log('clientId saved to localStorage:', user.clientId);
    } else {
      console.warn('No clientId found in user data (may be normal for ADMIN role)');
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
    if (token) {
      // Do not trust cached role/userId; validate with backend
      this.currentUser = null;
    }
  }

  /**
   * Validates current token against backend and refreshes user data.
   * Clears local session if invalid or user no longer exists.
   */
  validateSession() {
    const token = this.getToken();
    if (!token) {
      return of(null);
    }

    return this.http.get<any>(`${this.apiUrl}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    }).pipe(
      tap((res) => {
        const newUser: UserData = {
        token, 
          role: res.role as UserRole,
          nome: res.nome,
          userId: res.userId,
          email: res.email,
        };
        this.setUserData(newUser);
      }),
      catchError((err) => {
        this.clearStorage();
        throw err;
      })
    );
  }

  /**
   * Faz logout e redireciona para login
   */
  logout(): void {
    this.clearStorage();
    this.router.navigate(['/login']);
  }

  private clearStorage(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.roleKey);
    localStorage.removeItem(this.nomeKey);
    localStorage.removeItem(this.userIdKey);
    localStorage.removeItem(this.userEmailKey);
    this.currentUser = null;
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

  /**
   * Obtém o clientId do usuário atual (apenas para role CLIENT)
   */
  getClientId(): number | null {
    try {
      const clientIdStr = localStorage.getItem(this.clientIdKey);
      if (!clientIdStr) {
        return null;
      }
      const clientId = parseInt(clientIdStr);
      if (isNaN(clientId)) {
        console.warn('Invalid clientId in localStorage:', clientIdStr);
        return null;
      }
      return clientId;
    } catch (error) {
      console.error('Error getting clientId:', error);
      return null;
    }
  }
}
