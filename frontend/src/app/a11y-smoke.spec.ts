import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { EventsPageComponent } from './features/events/events-page.component';
import { MyBookingsPageComponent } from './features/bookings/my-bookings-page.component';
import { AdminEventsPageComponent } from './features/admin/admin-events-page.component';
import { NotFoundComponent } from './features/placeholders/not-found.component';

describe('A11y smoke checks', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  for (const [name, cmp] of [
    ['LoginComponent', LoginComponent],
    ['RegisterComponent', RegisterComponent],
    ['EventsPageComponent', EventsPageComponent],
    ['MyBookingsPageComponent', MyBookingsPageComponent],
    ['AdminEventsPageComponent', AdminEventsPageComponent],
    ['NotFoundComponent', NotFoundComponent],
  ] as const) {
    it(`${name} renders exactly one h1 and labels every input`, () => {
      const fixture = TestBed.createComponent(cmp as never);
      fixture.detectChanges();
      const el: HTMLElement = fixture.nativeElement;

      const h1s = el.querySelectorAll('h1');
      expect(h1s.length).withContext(`${name} h1 count`).toBe(1);

      const inputs = Array.from(el.querySelectorAll('input, select'));
      for (const input of inputs) {
        const hasLabel =
          Boolean(input.closest('label')) ||
          Boolean(input.id && el.querySelector(`label[for="${input.id}"]`)) ||
          Boolean(input.getAttribute('aria-label'));
        expect(hasLabel).withContext(`${name} input missing label`).toBeTrue();
      }
    });
  }
});
