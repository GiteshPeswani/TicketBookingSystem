import { Component, inject } from '@angular/core';
import { ToastService, ToastType } from './toast.service';

/**
 * Renders stacked, dismissible toast notifications in an aria-live region.
 */
@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div
      aria-live="polite"
      aria-atomic="false"
      class="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          role="status"
          [class]="toastClass(toast.type)"
          class="flex items-start justify-between gap-3 rounded-[5px] border-[1.5px] border-ink px-4 py-3 text-sm font-medium shadow-hard"
        >
          <span>{{ toast.text }}</span>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Dismiss notification"
            class="shrink-0 rounded px-1 text-xs font-mono uppercase tracking-wider hover:opacity-70"
          >
            [x]
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  toastClass(type: ToastType): string {
    switch (type) {
      case 'success':
        return 'bg-mustard text-ink';
      case 'error':
        return 'bg-tomato text-paper';
      default:
        return 'bg-paper-dark text-ink';
    }
  }
}
