import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'events' },
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    title: 'Create account',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    title: 'Forgot password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
  },
  {
    path: 'reset-password',
    title: 'Reset password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
  },
  {
    path: 'events',
    title: 'Events',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/events/events-page.component').then((m) => m.EventsPageComponent),
  },
  {
    path: 'bookings',
    title: 'My Bookings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/bookings/my-bookings-page.component').then(
        (m) => m.MyBookingsPageComponent
      ),
  },
  {
    path: 'admin',
    title: 'Admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-events-page.component').then(
        (m) => m.AdminEventsPageComponent
      ),
  },
  {
    path: '**',
    title: 'Not found',
    loadComponent: () =>
      import('./features/placeholders/not-found.component').then((m) => m.NotFoundComponent),
  },
];
