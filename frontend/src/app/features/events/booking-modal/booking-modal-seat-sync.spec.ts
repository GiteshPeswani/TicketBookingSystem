import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { BookingService } from '../../../core/bookings/booking.service';
import { Event } from '../../../core/models/event.models';
import { ToastService } from '../../../shared/ui/toast.service';
import { BookingModalComponent } from './booking-modal.component';

describe('BookingModalComponent seat sync', () => {
  let fixture: ComponentFixture<BookingModalComponent>;
  let component: BookingModalComponent;
  let bookingSpy: jasmine.SpyObj<BookingService>;

  const sampleEvent: Event = {
    id: 7,
    eventCode: 'THT-7',
    name: 'Classic Cinema',
    venue: 'Hall 1',
    category: 'THEATRE',
    dateTime: '2027-07-15T18:00:00',
    ticketPrice: 300,
    seatsAvailable: 40,
  };

  beforeEach(async () => {
    bookingSpy = jasmine.createSpyObj('BookingService', ['book']);
    bookingSpy.book.and.returnValue(
      of({
        id: 1,
        eventId: 7,
        eventName: 'Classic Cinema',
        tickets: 2,
        totalPrice: 600,
        bookedAt: '2027-06-01T10:00:00',
        status: 'CONFIRMED',
      })
    );

    await TestBed.configureTestingModule({
      imports: [BookingModalComponent],
      providers: [
        { provide: BookingService, useValue: bookingSpy },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['success', 'error']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(BookingModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('event', sampleEvent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('syncs selectedSeats and tickets when stepper + / - are used', () => {
    expect(component.tickets).toBe(1);
    expect(component.selectedSeats.length).toBe(1);

    component.increment();
    expect(component.tickets).toBe(2);
    expect(component.selectedSeats.length).toBe(2);

    component.decrement();
    expect(component.tickets).toBe(1);
    expect(component.selectedSeats.length).toBe(1);
  });

  it('sends ONLY tickets count to BookingService.book (no seat fields)', () => {
    component.increment();
    component.confirm();

    expect(bookingSpy.book).toHaveBeenCalledWith(7, 2);
  });
});
