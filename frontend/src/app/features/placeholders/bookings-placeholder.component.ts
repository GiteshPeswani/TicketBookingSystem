import { Component } from '@angular/core';

@Component({
  selector: 'app-bookings-placeholder',
  standalone: true,
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12">
      <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-8 shadow-hard">
        <p class="font-mono text-xs uppercase tracking-widest text-muted">My Stubs</p>
        <h1 class="mt-2 font-display text-3xl font-bold text-ink">My bookings</h1>
        <p class="mt-2 text-sm text-muted">Your confirmed and cancelled tickets will appear here.</p>
      </div>
    </section>
  `,
})
export class BookingsPlaceholderComponent {}
