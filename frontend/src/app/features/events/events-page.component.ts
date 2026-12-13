import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Event } from '../../core/models/event.models';
import { AppButtonComponent } from '../../shared/ui/app-button.component';
import { TicketCardComponent } from '../../shared/ui/ticket-card.component';
import { BookingModalComponent } from './booking-modal/booking-modal.component';
import { EventFilterBarComponent } from './event-filter-bar/event-filter-bar.component';
import { EventTicketCardComponent } from './event-ticket-card/event-ticket-card.component';
import { EventsStore } from './events.store';

@Component({
  selector: 'app-events-page',
  standalone: true,
  imports: [
    EventFilterBarComponent,
    EventTicketCardComponent,
    BookingModalComponent,
    TicketCardComponent,
    AppButtonComponent,
  ],
  providers: [EventsStore],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div class="flex flex-wrap items-end justify-between gap-4 border-b-[1.5px] border-line pb-5">
        <div>
          <h1 class="font-display text-[clamp(1.75rem,3vw,2.25rem)] font-bold text-ink">What's on</h1>
          <p class="mt-1 text-sm text-muted">Upcoming concerts, talks, matches, and stage shows.</p>
        </div>
        <span class="font-mono text-xs font-medium text-muted">
          {{ store.totalElements() }} {{ store.totalElements() === 1 ? 'event' : 'events' }}
        </span>
      </div>

      <div class="mt-6">
        <app-event-filter-bar
          [filters]="store.filters()"
          (filtersChange)="store.updateFilters($event.patch, $event.debounce)"
          (invalidChange)="store.setFiltersInvalid($event)"
          (clear)="store.clearFilters()"
        />
      </div>

      <div #gridTop class="mt-8">
        @if (store.loading()) {
          <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading events">
            @for (item of skeletonSlots; track item) {
              <app-ticket-card>
                <div ticket-body class="animate-pulse space-y-3">
                  <div class="h-4 w-20 rounded bg-line"></div>
                  <div class="h-6 w-3/4 rounded bg-line"></div>
                  <div class="h-4 w-1/2 rounded bg-line"></div>
                </div>
                <div ticket-stub class="flex animate-pulse items-center justify-between">
                  <div class="h-6 w-16 rounded bg-line"></div>
                  <div class="h-8 w-16 rounded bg-line"></div>
                </div>
              </app-ticket-card>
            }
          </div>
        } @else if (store.error()) {
          <div
            role="alert"
            class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-8 text-center shadow-hard"
          >
            <p class="font-display text-xl font-bold text-ink">Couldn't load the schedule.</p>
            <p class="mt-1.5 text-sm text-tomato">{{ store.error() }}</p>
            <div class="mt-5">
              <app-button variant="primary" (clicked)="store.refresh()">Retry</app-button>
            </div>
          </div>
        } @else if (store.results().length === 0) {
          <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-10 text-center shadow-hard">
            <p class="font-display text-xl font-bold text-ink">Nothing matches those filters.</p>
            <p class="mt-1.5 text-sm text-muted">Try widening your dates, venue, or price range.</p>
            <div class="mt-5">
              <app-button variant="secondary" (clicked)="store.clearFilters()">Clear filters</app-button>
            </div>
          </div>
        } @else {
          <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (ev of store.results(); track ev.id) {
              <app-event-ticket-card
                [event]="ev"
                [now]="now()"
                [user]="auth.user()"
                (bookClicked)="onBookClick($event)"
              />
            }
          </div>

          @if (store.totalPages() > 1) {
            <div class="mt-8 flex items-center justify-between border-t-[1.5px] border-line pt-5">
              <app-button
                variant="secondary"
                size="sm"
                [disabled]="store.page() === 0"
                (clicked)="goToPage(store.page() - 1)"
              >
                Previous
              </app-button>

              <span class="font-mono text-xs text-muted">
                Page {{ store.page() + 1 }} of {{ store.totalPages() }}
              </span>

              <app-button
                variant="secondary"
                size="sm"
                [disabled]="store.page() + 1 >= store.totalPages()"
                (clicked)="goToPage(store.page() + 1)"
              >
                Next
              </app-button>
            </div>
          }
        }
      </div>

      <app-booking-modal
        [event]="activeEvent()"
        [open]="modalOpen()"
        (closed)="closeModal()"
        (booked)="store.refresh()"
        (refreshRequested)="store.refresh()"
      />
    </section>
  `,
})
export class EventsPageComponent implements OnInit {
  readonly store = inject(EventsStore);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly gridTop = viewChild<ElementRef<HTMLElement>>('gridTop');
  readonly skeletonSlots = [1, 2, 3, 4, 5, 6];
  readonly now = signal(new Date());

  readonly selectedEventId = signal<number | null>(null);
  readonly modalOpen = signal(false);

  // Keep the modal bound to the latest event from the store so seat counts refresh in-place.
  readonly activeEvent = computed<Event | null>(() => {
    const id = this.selectedEventId();
    if (id === null) return null;
    return this.store.results().find((e) => e.id === id) ?? null;
  });

  ngOnInit(): void {
    this.store.init();
  }

  onBookClick(event: Event): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/events' } });
      return;
    }
    this.selectedEventId.set(event.id);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
    this.selectedEventId.set(null);
  }

  goToPage(nextPage: number): void {
    this.store.setPage(nextPage);
    this.gridTop()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
