import { Component } from '@angular/core';

@Component({
  selector: 'app-admin-placeholder',
  standalone: true,
  template: `
    <section class="mx-auto max-w-4xl px-4 py-12">
      <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-8 shadow-hard">
        <p class="font-mono text-xs uppercase tracking-widest text-muted">Management</p>
        <h1 class="mt-2 font-display text-3xl font-bold text-ink">Admin box office</h1>
        <p class="mt-2 text-sm text-muted">Event creation and seat management will appear here.</p>
      </div>
    </section>
  `,
})
export class AdminPlaceholderComponent {}
