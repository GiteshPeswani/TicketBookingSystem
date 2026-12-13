import { DestroyRef, Injectable, Component, inject, signal } from '@angular/core';

@Component({
  selector: 'app-offline-banner',
  standalone: true,
  template: `
    @if (offline()) {
      <div
        role="status"
        aria-live="polite"
        class="border-b-[1.5px] border-ink bg-mustard px-4 py-2 text-center font-mono text-xs font-semibold text-[#1B1A17]"
      >
        You're offline. Check your connection.
      </div>
    }
  `,
})
export class OfflineBannerComponent {
  private readonly destroyRef = inject(DestroyRef);
  readonly offline = signal(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  constructor() {
    const onOffline = () => this.offline.set(true);
    const onOnline = () => this.offline.set(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    this.destroyRef.onDestroy(() => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    });
  }
}
