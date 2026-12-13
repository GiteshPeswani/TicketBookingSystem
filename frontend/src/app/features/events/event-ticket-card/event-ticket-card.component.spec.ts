import { ComponentFixture, TestBed } from '@angular/core/testing';
import { User } from '../../../core/models/auth.models';
import { Event } from '../../../core/models/event.models';
import { EventTicketCardComponent } from './event-ticket-card.component';

describe('EventTicketCardComponent', () => {
  let fixture: ComponentFixture<EventTicketCardComponent>;
  const now = new Date('2027-06-01T12:00:00Z');
  const user: User = { id: 1, name: 'Alice', email: 'a@b.com', role: 'USER' };

  const baseEvent: Event = {
    id: 1,
    eventCode: 'EVT-1',
    name: 'Rock Night',
    venue: 'Main Arena',
    category: 'CONCERT',
    dateTime: '2027-06-10T18:00:00',
    ticketPrice: 499,
    seatsAvailable: 5,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EventTicketCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(EventTicketCardComponent);
    fixture.componentRef.setInput('now', now);
    fixture.componentRef.setInput('user', user);
  });

  it('shows Only N left when 1-10 seats and enables Book button', () => {
    fixture.componentRef.setInput('event', baseEvent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Only 5 left');
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(btn.disabled).toBeFalse();
  });

  it('disables Book button and shows Sold out stamp when seatsAvailable is 0', () => {
    fixture.componentRef.setInput('event', { ...baseEvent, seatsAvailable: 0 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sold out');
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(btn.disabled).toBeTrue();
  });

  it('disables Book button and shows Started stamp when event has started', () => {
    fixture.componentRef.setInput('event', { ...baseEvent, dateTime: '2027-06-01T11:00:00' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Started');
    const btn: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(btn.disabled).toBeTrue();
  });
});
