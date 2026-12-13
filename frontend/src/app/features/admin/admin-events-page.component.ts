import { Component, OnInit, inject, signal } from '@angular/core';
import { Event } from '../../core/models/event.models';
import { AppButtonComponent } from '../../shared/ui/app-button.component';
import { formatCurrency, formatEventDate } from '../../shared/utils/event-date.utils';
import { AddSeatsModalComponent } from './add-seats-modal/add-seats-modal.component';
import { AdminEventsStore } from './admin-events.store';
import { DeleteEventDialogComponent } from './delete-event-dialog/delete-event-dialog.component';
import { EventFormModalComponent } from './event-form-modal/event-form-modal.component';

@Component({
  selector: 'app-admin-events-page',
  standalone: true,
  imports: [
    AppButtonComponent,
    EventFormModalComponent,
    AddSeatsModalComponent,
    DeleteEventDialogComponent,
  ],
  providers: [AdminEventsStore],
  template: `
    <section class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <div class="flex flex-wrap items-end justify-between gap-4 border-b-[1.5px] border-line pb-5">
        <div>
          <h1 class="font-display text-[clamp(1.75rem,3vw,2.25rem)] font-bold text-ink">Admin box office</h1>
          <p class="mt-1 text-sm text-muted">Showing upcoming events only.</p>
        </div>
        <app-button variant="primary" (clicked)="openCreate()">New event</app-button>
      </div>

      <div class="mt-6">
        @if (store.loading()) {
          <div class="space-y-3 rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-6 shadow-hard" aria-busy="true">
            @for (slot of [1, 2, 3, 4]; track slot) {
              <div class="h-10 animate-pulse rounded bg-line"></div>
            }
          </div>
        } @else if (store.error()) {
          <div role="alert" class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-8 text-center shadow-hard">
            <p class="font-display text-xl font-bold text-ink">Couldn't load events.</p>
            <p class="mt-1.5 text-sm text-tomato">{{ store.error() }}</p>
            <div class="mt-5">
              <app-button variant="primary" (clicked)="store.refresh()">Retry</app-button>
            </div>
          </div>
        } @else if (store.items().length === 0) {
          <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-10 text-center shadow-hard">
            <p class="font-display text-xl font-bold text-ink">No upcoming events.</p>
            <p class="mt-1.5 text-sm text-muted">Create your first event to open ticket sales.</p>
          </div>
        } @else {
          <!-- Desktop table -->
          <div class="hidden overflow-x-auto rounded-[6px] border-[1.5px] border-ink bg-paper-dark shadow-hard md:block">
            <table class="w-full border-collapse text-left text-sm">
              <thead>
                <tr class="border-b-[1.5px] border-ink font-mono text-xs uppercase text-muted">
                  <th class="px-4 py-3">Code</th>
                  <th class="px-4 py-3">Name</th>
                  <th class="px-4 py-3">Venue</th>
                  <th class="px-4 py-3">Category</th>
                  <th class="px-4 py-3">Date (Local)</th>
                  <th class="px-4 py-3">Price</th>
                  <th class="px-4 py-3">Seats</th>
                  <th class="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (ev of store.items(); track ev.id) {
                  <tr class="border-b border-line last:border-b-0">
                    <td class="px-4 py-3 font-mono text-xs font-semibold text-ink">{{ ev.eventCode }}</td>
                    <td class="px-4 py-3 font-medium text-ink">{{ ev.name }}</td>
                    <td class="px-4 py-3 text-muted">{{ ev.venue }}</td>
                    <td class="px-4 py-3">
                      <span class="rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1B1A17]">
                        {{ ev.category }}
                      </span>
                    </td>
                    <td class="px-4 py-3 font-mono text-xs text-ink">{{ formatDate(ev.dateTime) }}</td>
                    <td class="px-4 py-3 font-mono text-xs text-ink">{{ formatMoney(ev.ticketPrice) }}</td>
                    <td class="px-4 py-3 font-mono text-xs">
                      @if (ev.seatsAvailable === 0) {
                        <span class="rounded-[3px] border border-tomato px-1.5 py-0.5 font-semibold text-tomato">
                          Sold out
                        </span>
                      } @else {
                        <span>{{ ev.seatsAvailable }}</span>
                      }
                    </td>
                    <td class="px-4 py-3 text-right">
                      <div class="inline-flex gap-1.5">
                        <app-button variant="secondary" size="sm" (clicked)="openEdit(ev)">Edit</app-button>
                        <app-button variant="secondary" size="sm" (clicked)="openAddSeats(ev)">Add seats</app-button>
                        <app-button variant="ghost" size="sm" (clicked)="openDelete(ev)">Delete</app-button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Mobile stacked cards -->
          <div class="space-y-3 md:hidden">
            @for (ev of store.items(); track ev.id) {
              <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-4 shadow-hard">
                <div class="flex items-center justify-between">
                  <span class="font-mono text-xs font-semibold text-muted">{{ ev.eventCode }}</span>
                  <span class="rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1B1A17]">
                    {{ ev.category }}
                  </span>
                </div>
                <h2 class="mt-1.5 font-display text-lg font-bold text-ink">{{ ev.name }}</h2>
                <p class="text-xs text-muted">{{ ev.venue }} &middot; {{ formatDate(ev.dateTime) }}</p>
                <div class="mt-3 flex items-center justify-between font-mono text-xs">
                  <span>{{ formatMoney(ev.ticketPrice) }}</span>
                  @if (ev.seatsAvailable === 0) {
                    <span class="text-tomato font-semibold">Sold out</span>
                  } @else {
                    <span>{{ ev.seatsAvailable }} seats</span>
                  }
                </div>
                <div class="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  <app-button variant="secondary" size="sm" (clicked)="openEdit(ev)">Edit</app-button>
                  <app-button variant="secondary" size="sm" (clicked)="openAddSeats(ev)">Add seats</app-button>
                  <app-button variant="ghost" size="sm" (clicked)="openDelete(ev)">Delete</app-button>
                </div>
              </div>
            }
          </div>

          @if (store.totalPages() > 1) {
            <div class="mt-6 flex items-center justify-between border-t-[1.5px] border-line pt-4">
              <app-button
                variant="secondary"
                size="sm"
                [disabled]="store.page() === 0"
                (clicked)="store.setPage(store.page() - 1)"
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
                (clicked)="store.setPage(store.page() + 1)"
              >
                Next
              </app-button>
            </div>
          }
        }
      </div>

      <app-event-form-modal
        [open]="formOpen()"
        [event]="editingEvent()"
        (closed)="formOpen.set(false)"
        (saved)="store.refresh()"
      />

      <app-add-seats-modal
        [open]="addSeatsOpen()"
        [event]="activeEvent()"
        (closed)="addSeatsOpen.set(false)"
        (updated)="store.refresh()"
      />

      <app-delete-event-dialog
        [open]="deleteOpen()"
        [event]="activeEvent()"
        (closed)="deleteOpen.set(false)"
        (deleted)="store.handleDeleted()"
      />
    </section>
  `,
})
export class AdminEventsPageComponent implements OnInit {
  readonly store = inject(AdminEventsStore);

  readonly formOpen = signal(false);
  readonly addSeatsOpen = signal(false);
  readonly deleteOpen = signal(false);
  readonly editingEvent = signal<Event | null>(null);
  readonly activeEvent = signal<Event | null>(null);

  ngOnInit(): void {
    this.store.load();
  }

  openCreate(): void {
    this.editingEvent.set(null);
    this.formOpen.set(true);
  }

  openEdit(ev: Event): void {
    this.editingEvent.set(ev);
    this.formOpen.set(true);
  }

  openAddSeats(ev: Event): void {
    this.activeEvent.set(ev);
    this.addSeatsOpen.set(true);
  }

  openDelete(ev: Event): void {
    this.activeEvent.set(ev);
    this.deleteOpen.set(true);
  }

  formatMoney(amount: number): string {
    return formatCurrency(amount);
  }

  formatDate(iso: string): string {
    return formatEventDate(iso);
  }
}
