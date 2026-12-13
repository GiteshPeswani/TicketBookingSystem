import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent } from './layout/footer.component';
import { NavbarComponent } from './layout/navbar.component';
import { OfflineBannerComponent } from './shared/ui/offline-banner.component';
import { ToastContainerComponent } from './shared/ui/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, FooterComponent, OfflineBannerComponent, ToastContainerComponent],
  template: `
    <div class="flex min-h-screen flex-col">
      <a
        href="#main-content"
        class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[4px] focus:border-[1.5px] focus:border-ink focus:bg-mustard focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:font-bold focus:text-ink focus:shadow-hard-sm"
      >
        Skip to content
      </a>
      <app-offline-banner />
      <app-navbar />
      <main id="main-content" tabindex="-1" class="flex-1 outline-none">
        <router-outlet />
      </main>
      <app-footer />
      <app-toast-container />
    </div>
  `,
})
export class App {}
