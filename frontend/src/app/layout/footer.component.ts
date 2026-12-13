import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="mt-auto border-t-[1.5px] border-line bg-paper py-6">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted sm:flex-row sm:px-6">
        <span class="font-mono">SEATR // TICKET SYSTEM</span>
        <span>All times shown in UTC unless noted.</span>
      </div>
    </footer>
  `,
})
export class FooterComponent {}
