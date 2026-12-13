import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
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
const MAX_TIMEOUT_MS = 2_147_483_647;

/**
 * Manages authentication state, auto-logout timers, and cross-tab session sync.
 *
 * Security tradeoff: storing the JWT in localStorage survives page reloads
 * and works cleanly across tabs, but is readable by any script running on the
 * origin (XSS). Mitigated by strict Angular template sanitization and short token TTL.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly _token = signal<string | null>(null);
  private readonly _user = signal<User | null>(null);
  private logoutTimer: ReturnType<typeof setTimeout> | null = null;

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._token() !== null && this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'ADMIN');

  constructor() {
    this.restoreSession();

    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY && e.newValue === null && this._token() !== null) {
        this.logout();
      }
    };
    const onVisibility = () => {
      if (this._token() !== null) {
        this.checkExpiry();
      }
    };

    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibility);
    this.destroyRef.onDestroy(() => {
      this.clearLogoutTimer();
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
    });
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
    this.clearLogoutTimer();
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
    this.scheduleAutoLogout(expiresAt);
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
      this.scheduleAutoLogout(expiresAt);
    } catch {
      this.logout();
    }
  }

  private checkExpiry(): void {
    const expiresAt = Number(localStorage.getItem(EXPIRES_AT_KEY));
    if (!Number.isFinite(expiresAt) || Date.now() >= expiresAt) {
      this.logout();
    }
  }

  private scheduleAutoLogout(expiresAt: number): void {
    this.clearLogoutTimer();
    const delay = Math.max(0, expiresAt - Date.now());
    const clampedDelay = Math.min(delay, MAX_TIMEOUT_MS);
    this.logoutTimer = setTimeout(() => {
      if (Date.now() >= expiresAt) {
        this.logout();
      } else {
        this.scheduleAutoLogout(expiresAt);
      }
    }, clampedDelay);
  }

  private clearLogoutTimer(): void {
    if (this.logoutTimer !== null) {
      clearTimeout(this.logoutTimer);
      this.logoutTimer = null;
    }
  }
}
