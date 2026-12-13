import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ModalRegistryService {
  readonly forceCloseTick = signal(0);

  closeAll(): void {
    this.forceCloseTick.update((n) => n + 1);
  }
}
