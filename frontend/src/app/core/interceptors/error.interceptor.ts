import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { ModalRegistryService } from '../../shared/ui/modal-registry.service';
import { ToastService } from '../../shared/ui/toast.service';

let handlingExpiry = false;

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);
  const modalRegistry = inject(ModalRegistryService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !req.url.includes('/api/auth/')) {
        if (error.status === 401) {
          if (!handlingExpiry) {
            handlingExpiry = true;
            const currentUrl = router.url && !router.url.startsWith('/login') ? router.url : '/events';
            authService.logout();
            modalRegistry.closeAll();
            toast.error('Your session expired. Please sign in again.');
            router.navigate(['/login'], {
              queryParams: { reason: 'expired', returnUrl: currentUrl },
            });
            setTimeout(() => {
              handlingExpiry = false;
            }, 300);
          }
        } else if (error.status === 403) {
          toast.error("You don't have access to that.");
        }
      }
      return throwError(() => error);
    })
  );
};
