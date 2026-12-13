import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  LoginRequest,
  MessageResponse,
  RegisterRequest,
  ResetPasswordRequest,
  User,
} from '../models/auth.models';

const TOKEN_KEY = 'tbs_token';
const USER_KEY = 'tbs_user';
const EXPIRES_AT_KEY = 'tbs_expires_at';

/**
 * Manages authentication state and JWT session persistence.
 *
 * Security tradeoff: storing the JWT in localStorage survives page reloads
 * and works cleanly across tabs, but is readable by any script running on the
 * origin (XSS). Mitigated by strict Angular template sanitization and short token TTL.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _token = signal<string | null>(null);
  private readonly _user = signal<User | null>(null);

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._token() !== null && this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'ADMIN');

  constructor() {
    this.restoreSession();
  }

  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/api/auth/login`, request).pipe(
      tap((res) => this.persistSession(res))
    );
  }

  register(request: RegisterRequest): Observable<User> {
    return this.http.post<User>(`${environment.apiUrl}/api/auth/register`, request);
  }

  forgotPassword(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${environment.apiUrl}/api/auth/forgot-password`, {
      email,
    });
  }

  resetPassword(request: ResetPasswordRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(
      `${environment.apiUrl}/api/auth/reset-password`,
      request
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXPIRES_AT_KEY);
    this._token.set(null);
    this._user.set(null);
  }

  private persistSession(res: AuthResponse): void {
    const expiresAt = Date.now() + res.expiresIn;
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    localStorage.setItem(EXPIRES_AT_KEY, String(expiresAt));
    this._token.set(res.token);
    this._user.set(res.user);
  }

  private restoreSession(): void {
    const token = localStorage.getItem(TOKEN_KEY);
    const userJson = localStorage.getItem(USER_KEY);
    const expiresAtRaw = localStorage.getItem(EXPIRES_AT_KEY);

    if (!token || !userJson || !expiresAtRaw) {
      return;
    }

    const expiresAt = Number(expiresAtRaw);
    if (!Number.isFinite(expiresAt) || Date.now() >= expiresAt) {
      this.logout();
      return;
    }

    try {
      const user = JSON.parse(userJson) as User;
      this._token.set(token);
      this._user.set(user);
    } catch {
      this.logout();
    }
  }
}
