import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Printed ticket-stub container with dashed perforation divider and CSS semicircle notches.
 * Project header/main content with [ticket-body] and stub content with [ticket-stub].
 */
@Component({
  selector: 'app-ticket-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative overflow-hidden rounded-[6px] border-[1.5px] border-ink bg-paper-dark shadow-hard">
      <div class="p-6">
        <ng-content select="[ticket-body]" />
      </div>

      <div class="relative flex items-center">
        <span
          aria-hidden="true"
          class="absolute -left-3 h-6 w-6 rounded-full border-[1.5px] border-ink bg-paper"
        ></span>
        <div class="w-full border-t-[1.5px] border-dashed border-ink/40 mx-4"></div>
        <span
          aria-hidden="true"
          class="absolute -right-3 h-6 w-6 rounded-full border-[1.5px] border-ink bg-paper"
        ></span>
      </div>

      <div class="p-6">
        <ng-content select="[ticket-stub]" />
      </div>
    </div>
  `,
})
export class TicketCardComponent {}
