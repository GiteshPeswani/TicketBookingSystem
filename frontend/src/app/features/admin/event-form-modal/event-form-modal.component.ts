import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, input, output } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { EventService } from '../../../core/events/event.service';
import { Category, Event, EventRequest } from '../../../core/models/event.models';
import { mapApiError } from '../../../core/utils/api-error.mapper';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { ModalComponent } from '../../../shared/ui/modal.component';
import { ToastService } from '../../../shared/ui/toast.service';
import { localInputToUtcIso, utcIsoToLocalInput } from '../../../shared/utils/event-date.utils';

function integerValidator(control: AbstractControl): ValidationErrors | null {
  const val = control.value;
  if (val === null || val === undefined || val === '') return null;
  return Number.isInteger(Number(val)) ? null : { notInteger: true };
}

const CATEGORIES: Category[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

@Component({
  selector: 'app-event-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, AppButtonComponent],
  template: `
    <app-modal [open]="open()" [title]="event() ? 'Edit event' : 'New event'" (closed)="closed.emit()">
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-3.5" novalidate>
        <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
          <span>Event code</span>
          <input
            type="text"
            formControlName="eventCode"
            (blur)="onCodeBlur()"
            placeholder="CON-001"
            class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm uppercase text-ink"
          />
          @if (controlError('eventCode')) {
            <span role="alert" class="text-xs font-medium text-tomato">{{ controlError('eventCode') }}</span>
          }
        </label>

        <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
          <span>Name</span>
          <input
            type="text"
            formControlName="name"
            placeholder="Midnight Jazz"
            class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 text-sm text-ink"
          />
          @if (controlError('name')) {
            <span role="alert" class="text-xs font-medium text-tomato">{{ controlError('name') }}</span>
          }
        </label>

        <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
          <span>Venue</span>
          <input
            type="text"
            formControlName="venue"
            placeholder="City Arena"
            class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 text-sm text-ink"
          />
          @if (controlError('venue')) {
            <span role="alert" class="text-xs font-medium text-tomato">{{ controlError('venue') }}</span>
          }
        </label>

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Category</span>
            <select
              formControlName="category"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 text-sm text-ink"
            >
              @for (cat of categories; track cat) {
                <option [value]="cat">{{ cat }}</option>
              }
            </select>
          </label>

          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Date &amp; time (local)</span>
            <input
              type="datetime-local"
              formControlName="dateTime"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
            />
            @if (controlError('dateTime')) {
              <span role="alert" class="text-xs font-medium text-tomato">{{ controlError('dateTime') }}</span>
            }
          </label>
        </div>

        @if (pastDateWarning) {
          <p class="rounded-[4px] border border-ink bg-mustard px-3 py-1.5 text-xs font-medium text-[#1B1A17]">
            This event will not appear in the public list.
          </p>
        }

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Ticket price (INR)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              formControlName="ticketPrice"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
            />
            @if (controlError('ticketPrice')) {
              <span role="alert" class="text-xs font-medium text-tomato">{{ controlError('ticketPrice') }}</span>
            }
          </label>

          <label class="flex flex-col gap-1 text-xs font-semibold text-ink">
            <span>Seats available</span>
            <input
              type="number"
              min="0"
              step="1"
              formControlName="seatsAvailable"
              class="rounded-[5px] border-[1.5px] border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
            />
            @if (controlError('seatsAvailable')) {
              <span role="alert" class="text-xs font-medium text-tomato">{{ controlError('seatsAvailable') }}</span>
            }
          </label>
        </div>

        <div class="mt-2 flex justify-end gap-2.5">
          <app-button variant="ghost" [disabled]="loading" (clicked)="closed.emit()">Cancel</app-button>
          <app-button type="submit" variant="primary" [loading]="loading">
            {{ event() ? 'Save changes' : 'Create event' }}
          </app-button>
        </div>
      </form>
    </app-modal>
  `,
})
export class EventFormModalComponent {
  private readonly fb = inject(FormBuilder);
  private readonly eventService = inject(EventService);
  private readonly toast = inject(ToastService);

  readonly open = input(false);
  readonly event = input<Event | null>(null);
  readonly closed = output<void>();
  readonly saved = output<Event>();

  readonly categories = CATEGORIES;
  readonly form = this.fb.group({
    eventCode: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(50)]),
    name: this.fb.nonNullable.control('', [Validators.required]),
    venue: this.fb.nonNullable.control('', [Validators.required]),
    category: this.fb.nonNullable.control<Category>('CONCERT', [Validators.required]),
    dateTime: this.fb.nonNullable.control('', [Validators.required]),
    ticketPrice: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
    seatsAvailable: this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(0),
      integerValidator,
    ]),
  });

  loading = false;

  get pastDateWarning(): boolean {
    if (this.event()) return false;
    const raw = this.form.get('dateTime')?.value;
    if (!raw) return false;
    return new Date(raw).getTime() <= Date.now();
  }

  constructor() {
    effect(() => {
      if (!this.open()) return;
      const ev = this.event();
      if (ev) {
        this.form.reset({
          eventCode: ev.eventCode,
          name: ev.name,
          venue: ev.venue,
          category: ev.category,
          dateTime: utcIsoToLocalInput(ev.dateTime),
          ticketPrice: ev.ticketPrice,
          seatsAvailable: ev.seatsAvailable,
        });
      } else {
        this.form.reset({
          eventCode: '',
          name: '',
          venue: '',
          category: 'CONCERT',
          dateTime: '',
          ticketPrice: null,
          seatsAvailable: null,
        });
      }
    });
  }

  onCodeBlur(): void {
    const ctrl = this.form.get('eventCode');
    if (ctrl && typeof ctrl.value === 'string') {
      ctrl.setValue(ctrl.value.trim().toUpperCase());
    }
  }

  onSubmit(): void {
    if (this.loading) return;
    this.onCodeBlur();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: EventRequest = {
      eventCode: raw.eventCode,
      name: raw.name.trim(),
      venue: raw.venue.trim(),
      category: raw.category,
      dateTime: localInputToUtcIso(raw.dateTime),
      ticketPrice: Number(raw.ticketPrice),
      seatsAvailable: Number(raw.seatsAvailable),
    };

    const existing = this.event();
    const call$ = existing
      ? this.eventService.update(existing.id, payload)
      : this.eventService.create(payload);

    this.loading = true;
    call$.pipe(finalize(() => (this.loading = false))).subscribe({
      next: (savedEvent) => {
        this.toast.success(`Saved event ${savedEvent.eventCode}.`);
        this.saved.emit(savedEvent);
        this.closed.emit();
      },
      error: (err: unknown) => {
        const mapped = mapApiError(err);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.form.get('eventCode')?.setErrors({ server: mapped.message });
          this.form.get('eventCode')?.markAsTouched();
          return;
        }
        if (err instanceof HttpErrorResponse && err.status === 400 && Object.keys(mapped.fieldErrors).length > 0) {
          for (const [field, msg] of Object.entries(mapped.fieldErrors)) {
            const ctrl = this.form.get(field);
            if (ctrl) {
              ctrl.setErrors({ server: msg });
              ctrl.markAsTouched();
            }
          }
          return;
        }
        this.toast.error(mapped.message);
        if (err instanceof HttpErrorResponse && (err.status === 403 || err.status === 404)) {
          this.closed.emit();
        }
      },
    });
  }

  controlError(name: string): string | null {
    const ctrl = this.form.get(name);
    if (!ctrl || (!ctrl.touched && !ctrl.dirty) || !ctrl.errors) return null;
    if (ctrl.hasError('server')) return ctrl.getError('server');
    if (ctrl.hasError('required')) return 'This field is required.';
    if (ctrl.hasError('maxlength')) return 'Maximum 50 characters.';
    if (ctrl.hasError('min')) return 'Must be 0 or greater.';
    if (ctrl.hasError('notInteger')) return 'Must be a whole number.';
    return 'Invalid value.';
  }
}
