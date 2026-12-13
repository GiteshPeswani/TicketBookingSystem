import { Component } from '@angular/core';
import { TicketCardComponent } from '../../shared/ui/ticket-card.component';

/**
 * Two-column box-office layout for login and register pages with a sample printed ticket stub.
 */
@Component({
  selector: 'app-auth-shell',
  standalone: true,
  imports: [TicketCardComponent],
  template: `
    <section class="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <div class="grid items-start gap-8 lg:grid-cols-12">
        <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-6 shadow-hard sm:p-8 lg:col-span-7">
          <ng-content />
        </div>

        <aside class="lg:col-span-5" aria-label="Sample ticket preview">
          <app-ticket-card>
            <div ticket-body>
              <div class="flex items-center justify-between">
                <span class="rounded-[3px] border border-ink bg-mustard px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-ink">
                  ADMIT ONE
                </span>
                <span class="font-mono text-xs text-muted">EVT-0042</span>
              </div>

              <h2 class="mt-4 font-display text-2xl font-bold leading-tight text-ink">
                Midnight Quartet at Town Hall
              </h2>
              <p class="mt-2 text-sm text-muted">
                Main Auditorium &middot; Row C, Seat 14
              </p>

              <div class="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 text-xs">
                <div>
                  <span class="block font-mono uppercase text-muted">Date (UTC)</span>
                  <span class="mt-0.5 block font-mono font-semibold text-ink">18 OCT 2027</span>
                </div>
                <div>
                  <span class="block font-mono uppercase text-muted">Doors</span>
                  <span class="mt-0.5 block font-mono font-semibold text-ink">19:30 UTC</span>
                </div>
              </div>
            </div>

            <div ticket-stub class="flex items-center justify-between">
              <div>
                <span class="block font-mono text-[11px] uppercase text-muted">Box Office Stub</span>
                <span class="font-mono text-lg font-bold text-tomato">$48.00</span>
              </div>
              <div class="flex gap-1" aria-hidden="true">
                <span class="h-8 w-1 bg-ink"></span>
                <span class="h-8 w-0.5 bg-ink"></span>
                <span class="h-8 w-1.5 bg-ink"></span>
                <span class="h-8 w-0.5 bg-ink"></span>
                <span class="h-8 w-1 bg-ink"></span>
                <span class="h-8 w-1 bg-ink"></span>
                <span class="h-8 w-0.5 bg-ink"></span>
                <span class="h-8 w-1.5 bg-ink"></span>
              </div>
            </div>
          </app-ticket-card>
        </aside>
      </div>
    </section>
  `,
})
export class AuthShellComponent {}
