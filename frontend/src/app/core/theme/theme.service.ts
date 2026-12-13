import { Injectable, signal } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'tbs_theme';

/**
 * Manages light/dark mode preference persisted in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _theme = signal<ThemeMode>('light');
  readonly theme = this._theme.asReadonly();

  constructor() {
    const saved = localStorage.getItem(THEME_KEY);
    const initial: ThemeMode = saved === 'dark' ? 'dark' : 'light';
    this.applyTheme(initial);
  }

  toggle(): void {
    const next: ThemeMode = this._theme() === 'light' ? 'dark' : 'light';
    this.applyTheme(next);
  }

  private applyTheme(mode: ThemeMode): void {
    this._theme.set(mode);
    localStorage.setItem(THEME_KEY, mode);
    if (mode === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
}
