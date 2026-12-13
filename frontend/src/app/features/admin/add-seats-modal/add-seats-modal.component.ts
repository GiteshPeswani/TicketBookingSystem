import { Component, effect, inject, input, output } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { EventService } from '../../../core/events/event.service';
import { Event } from '../../../core/models/event.models';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { ModalComponent } from '../../../shared/ui/modal.component';
import { ToastService } from '../../../shared/ui/toast.service';

function wholePositiveValidator(control: AbstractControl): ValidationErrors | null {
  const val = control.value;
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  return Number.isInteger(num) && num >= 1 ? null : { invalidSeats: true };
}

@Component({
  selector: 'app-add-seats-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, AppButtonComponent],
  template: `
    <app-modal [open]="open()" title="Add seats" (closed)="closed.emit()">
      @if (event(); as ev) {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4" novalidate>
          <div class="rounded-[5px] border border-line bg-paper-dark p-3.5 text-xs">
            <span class="font-mono text-muted">{{ ev.eventCode }}</span>
            <p class="mt-0.5 font-display text-base font-bold text-ink">{{ ev.name }}</p>
            <p class="mt-1 font-mono text-ink">
              Current seats: {{ ev.seatsAvailable }} &rarr; New total: {{ newTotalPreview() }}
            </p>
          </div>

          @if (errorMessage) {
            <div role="alert" class="rounded-[5px] border-[1.5px] border-ink bg-tomato px-3 py-2 text-xs font-medium text-paper">
              {{ errorMessage }}
            </div>
          }

          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Seats to add</span>
            <input
              type="number"
              min="1"
              step="1"
              formControlName="seats"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
            />
            @if (form.get('seats')?.touched && form.get('seats')?.errors) {
              <span role="alert" class="text-xs font-medium text-tomato">
                Enter a whole number of at least 1.
              </span>
            }
          </label>

          <div class="flex justify-end gap-2.5">
            <app-button variant="ghost" [disabled]="loading" (clicked)="closed.emit()">Cancel</app-button>
            <app-button type="submit" variant="primary" [loading]="loading">Add seats</app-button>
          </div>
        </form>
      }
    </app-modal>
  `,
})
export class AddSeatsModalComponent {
  private readonly fb = inject(FormBuilder);
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);

  readonly open = input(false);
  readonly event = input<Event | null>(null);
  readonly closed = output<void>();
  readonly updated = output<Event>();

  readonly form = this.fb.group({
    seats: this.fb.control<number | null>(1, [Validators.required, Validators.min(1), wholePositiveValidator]),
  });

  loading = false;
  errorMessage: string | null = null;

  constructor() {
    effect(() => {
      if (this.open()) {
        this.form.reset({ seats: 1 });
        this.errorMessage = null;
      }
    });
  }

  newTotalPreview(): number {
    const current = this.event()?.seatsAvailable ?? 0;
    const added = Number(this.form.get('seats')?.value ?? 0);
    return Number.isFinite(added) && added > 0 ? current + Math.trunc(added) : current;
  }

  onSubmit(): void {
    const ev = this.event();
    if (!ev || this.loading) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const seats = Number(this.form.getRawValue().seats);
    this.loading = true;
    this.errorMessage = null;

    this.eventService
      .addSeats(ev.id, seats)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (updatedEvent) => {
          this.toast.success(`Added ${seats} seats to ${updatedEvent.eventCode}.`);
          this.updated.emit(updatedEvent);
          this.closed.emit();
        },
        error: (err: unknown) => {
          this.errorMessage = mapApiError(err).message;
        },
      });
  }
}
