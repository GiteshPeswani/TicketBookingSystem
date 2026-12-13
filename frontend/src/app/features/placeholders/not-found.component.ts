import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppButtonComponent } from '../../shared/ui/app-button.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, AppButtonComponent],
  template: `
    <section class="mx-auto max-w-xl px-4 py-16 text-center">
      <div class="rounded-[6px] border-[1.5px] border-ink bg-paper-dark p-10 shadow-hard">
        <p class="font-mono text-sm font-semibold text-tomato">ERROR 404</p>
        <h1 class="mt-2 font-display text-3xl font-bold text-ink">No show at this address.</h1>
        <p class="mt-3 text-sm text-muted">
          The page you asked for isn't on the schedule.
        </p>
        <div class="mt-6">
          <a routerLink="/events">
            <app-button variant="primary">Back to events</app-button>
          </a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundComponent {}
