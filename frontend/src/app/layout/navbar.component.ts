import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { AppButtonComponent } from '../shared/ui/app-button.component';

/**
 * Top navigation bar with Fraunces wordmark, role-aware links, and accessible mobile menu.
 */
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, AppButtonComponent],
  template: `
    <header class="border-b-[1.5px] border-ink bg-paper">
      <nav
        aria-label="Main navigation"
        class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6"
      >
        <a routerLink="/events" class="flex items-center gap-2.5 text-ink no-underline">
          <span
            class="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border-[1.5px] border-ink bg-tomato text-paper shadow-hard-sm"
            aria-hidden="true"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
              <path d="M13 5v2M13 17v2M13 11v2" />
            </svg>
          </span>
          <span class="font-display text-xl font-bold tracking-tight">BoxOffice</span>
        </a>

        <!-- Desktop links -->
        <div class="hidden items-center gap-6 md:flex">
          <a
            routerLink="/events"
            routerLinkActive="text-tomato underline underline-offset-4"
            class="text-sm font-medium text-ink hover:text-tomato"
          >
            Events
          </a>

          @if (auth.isLoggedIn() && !auth.isAdmin()) {
            <a
              routerLink="/bookings"
              routerLinkActive="text-tomato underline underline-offset-4"
              class="text-sm font-medium text-ink hover:text-tomato"
            >
              My Bookings
            </a>
          }

          @if (auth.isAdmin()) {
            <a
              routerLink="/admin"
              routerLinkActive="text-tomato underline underline-offset-4"
              class="text-sm font-medium text-ink hover:text-tomato"
            >
              Admin
            </a>
          }
        </div>

        <!-- Desktop auth actions -->
        <div class="hidden items-center gap-3 md:flex">
          @if (auth.isLoggedIn()) {
            <div class="flex items-center gap-2 rounded-[5px] border-[1.5px] border-ink bg-paper-dark px-3 py-1.5 text-xs">
              <span class="font-semibold text-ink">{{ auth.user()?.name }}</span>
              <span class="rounded-[3px] border border-ink bg-mustard px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase">
                {{ auth.user()?.role }}
              </span>
            </div>
            <app-button variant="secondary" size="sm" (clicked)="logout()">
              Sign out
            </app-button>
          } @else {
            <a routerLink="/login" class="text-sm font-medium text-ink hover:text-tomato">Sign in</a>
            <a routerLink="/register">
              <app-button variant="primary" size="sm">Create account</app-button>
            </a>
          }
        </div>

        <!-- Mobile hamburger -->
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-[5px] border-[1.5px] border-ink bg-paper-dark p-2 text-ink md:hidden"
          [attr.aria-expanded]="mobileOpen()"
          aria-controls="mobile-nav-menu"
          aria-label="Toggle navigation menu"
          (click)="mobileOpen.set(!mobileOpen())"
        >
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            @if (mobileOpen()) {
              <path d="M18 6 6 18M6 6l12 12" />
            } @else {
              <path d="M3 12h18M3 6h18M3 18h18" />
            }
          </svg>
        </button>
      </nav>

      @if (mobileOpen()) {
        <div id="mobile-nav-menu" class="border-t-[1.5px] border-line bg-paper-dark px-4 py-4 md:hidden">
          <div class="flex flex-col gap-3">
            <a routerLink="/events" (click)="mobileOpen.set(false)" class="text-sm font-medium text-ink">
              Events
            </a>
            @if (auth.isLoggedIn() && !auth.isAdmin()) {
              <a routerLink="/bookings" (click)="mobileOpen.set(false)" class="text-sm font-medium text-ink">
                My Bookings
              </a>
            }
            @if (auth.isAdmin()) {
              <a routerLink="/admin" (click)="mobileOpen.set(false)" class="text-sm font-medium text-ink">
                Admin
              </a>
            }
            <div class="border-t border-line pt-3 flex flex-col gap-2">
              @if (auth.isLoggedIn()) {
                <div class="text-xs text-muted">
                  Signed in as <strong class="text-ink">{{ auth.user()?.name }}</strong> ({{ auth.user()?.role }})
                </div>
                <app-button variant="secondary" size="sm" (clicked)="logout(); mobileOpen.set(false)">
                  Sign out
                </app-button>
              } @else {
                <a routerLink="/login" (click)="mobileOpen.set(false)" class="text-sm font-medium text-ink">
                  Sign in
                </a>
                <a routerLink="/register" (click)="mobileOpen.set(false)">
                  <app-button variant="primary" size="sm" [fullWidth]="true">Create account</app-button>
                </a>
              }
            </div>
          </div>
        </div>
      }
    </header>
  `,
})
export class NavbarComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly mobileOpen = signal(false);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
