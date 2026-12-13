import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { User } from '../../../core/models/auth.models';
import { Event } from '../../../core/models/event.models';
import { AppButtonComponent } from '../../../shared/ui/app-button.component';
import { TicketCardComponent } from '../../../shared/ui/ticket-card.component';
import { getBookState } from '../../../shared/utils/booking-rules';
import { formatCurrency, formatEventDate, hasStarted, isSoldOut } from '../../../shared/utils/event-date.utils';

@Component({
  selector: 'app-event-ticket-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TicketCardComponent, AppButtonComponent],
  template: `
    <div [class.opacity-65]="started()" class="relative h-full">
      <app-ticket-card>
        <div ticket-body class="relative">
          @if (started()) {
            <span
              class="pointer-events-none absolute right-0 top-0 -rotate-6 rounded-[4px] border-2 border-muted px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-muted"
            >
              Started
            </span>
          } @else if (soldOut()) {
            <span
              class="pointer-events-none absolute right-0 top-0 -rotate-6 rounded-[4px] border-2 border-tomato px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-wider text-tomato"
            >
              Sold out
            </span>
          }

          <span
            class="inline-block rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-ink"
          >
            {{ event().category }}
          </span>

          <h2 class="mt-3 break-words line-clamp-2 font-display text-xl font-bold leading-snug text-ink">
            {{ event().name }}
          </h2>

          <p class="mt-1.5 break-words line-clamp-2 text-sm text-muted">{{ event().venue }}</p>

          <p class="mt-3 font-mono text-xs text-ink">
            {{ formattedDate() }}
          </p>
        </div>

        <div ticket-stub class="flex items-center justify-between gap-3">
          <div>
            <span class="block font-mono text-[11px] text-muted">{{ event().eventCode }}</span>
            <span class="block font-mono text-lg font-bold text-ink">
              {{ formattedPrice() }}
            </span>
            @if (!soldOut() && !started()) {
              @if (event().seatsAvailable <= 10) {
                <span class="block text-xs font-semibold text-tomato">
                  Only {{ event().seatsAvailable }} left
                </span>
              } @else {
                <span class="block text-xs text-muted">
                  {{ event().seatsAvailable }} seats left
                </span>
              }
            }
          </div>

          <app-button
            variant="primary"
            size="sm"
            [disabled]="buttonDisabled()"
            [attr.title]="disabledTooltip()"
            [attr.aria-description]="disabledTooltip()"
            (clicked)="bookClicked.emit(event())"
          >
            Book
          </app-button>
        </div>
      </app-ticket-card>
    </div>
  `,
})
export class EventTicketCardComponent {
  readonly event = input.required<Event>();
  readonly now = input<Date>(new Date());
  readonly user = input<User | null>(null);
  readonly bookClicked = output<Event>();

  readonly started = computed(() => hasStarted(this.event().dateTime, this.now()));
  readonly soldOut = computed(() => isSoldOut(this.event()));
  readonly formattedDate = computed(() => formatEventDate(this.event().dateTime));
  readonly formattedPrice = computed(() => formatCurrency(this.event().ticketPrice));
  readonly bookState = computed(() => getBookState(this.event(), this.now(), this.user()));

  // Logged-out users still click Book so they get redirected to /login with returnUrl.
  readonly buttonDisabled = computed(
    () => this.bookState().reason === 'sold-out' || this.bookState().reason === 'started'
  );

  readonly disabledTooltip = computed(() => {
    const reason = this.bookState().reason;
    if (reason === 'sold-out') return 'Event is sold out';
    if (reason === 'started') return 'Event has already started';
    return null;
  });
}
