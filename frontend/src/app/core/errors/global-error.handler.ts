import { ErrorHandler, Injectable, inject } from '@angular/core';
import { ToastService } from '../../shared/ui/toast.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly toast = inject(ToastService);

  handleError(error: unknown): void {
    console.error('Unhandled application error:', error);
    this.toast.error('Something went wrong. Please try again.');
  }
}
