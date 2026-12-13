import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, output } from '@angular/core';
import { finalize } from 'rxjs';
import { EventService } from '../../../core/events/event.service';
import { Event } from '../../../core/models/event.models';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { ModalComponent } from '../../../shared/ui/modal.component';
import { ToastService } from '../../../shared/ui/toast.service';

@Component({
  selector: 'app-delete-event-dialog',
  standalone: true,
  imports: [ModalComponent, AppButtonComponent],
  template: `
    <app-modal [open]="open()" title="Delete event" (closed)="closed.emit()">
      @if (event(); as ev) {
        <div class="flex flex-col gap-4">
          <p class="text-sm text-ink">
            Delete <strong>{{ ev.name }}</strong>
            (<span class="font-mono">{{ ev.eventCode }}</span>)? This cannot be undone.
          </p>

          @if (errorMessage) {
            <div role="alert" class="rounded-[5px] border-[1.5px] border-ink bg-tomato px-3.5 py-2.5 text-xs font-medium text-paper">
              <p>{{ errorMessage }}</p>
              <p class="mt-1 opacity-90">Events with bookings can't be deleted.</p>
            </div>
          }

          <div class="flex justify-end gap-2.5">
            <app-button variant="ghost" [disabled]="loading" (clicked)="closed.emit()">Cancel</app-button>
            <app-button variant="danger" [loading]="loading" (clicked)="confirm()">Delete</app-button>
          </div>
        </div>
      }
    </app-modal>
  `,
})
export class DeleteEventDialogComponent {
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);

  readonly open = input(false);
  readonly event = input<Event | null>(null);
  readonly closed = output<void>();
  readonly deleted = output<void>();

  loading = false;
  errorMessage: string | null = null;

  constructor() {
    effect(() => {
      if (this.open()) {
        this.errorMessage = null;
      }
    });
  }

  confirm(): void {
    const ev = this.event();
    if (!ev || this.loading) return;

    this.loading = true;
    this.errorMessage = null;

    this.eventService
      .remove(ev.id)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: () => {
          this.toast.success(`Deleted ${ev.eventCode}.`);
          this.deleted.emit();
          this.closed.emit();
        },
        error: (err: unknown) => {
          const msg = mapApiError(err).message;
          if (err instanceof HttpErrorResponse && err.status === 409) {
            this.errorMessage = msg;
            return;
          }
          this.toast.error(msg);
          this.closed.emit();
        },
      });
  }
}
