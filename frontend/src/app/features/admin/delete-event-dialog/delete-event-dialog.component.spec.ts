import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { EventService } from '../../../core/events/event.service';
import { Event } from '../../../core/models/event.models';
import { ToastService } from '../../../shared/ui/toast.service';
import { DeleteEventDialogComponent } from './delete-event-dialog.component';

describe('DeleteEventDialogComponent', () => {
  let fixture: ComponentFixture<DeleteEventDialogComponent>;
  let component: DeleteEventDialogComponent;
  let eventSpy: jasmine.SpyObj<EventService>;

  const sampleEvent: Event = {
    id: 8,
    eventCode: 'CON-8',
    name: 'Delete Me',
    venue: 'Arena',
    category: 'CONCERT',
    dateTime: '2027-08-01T18:00:00',
    ticketPrice: 100,
    seatsAvailable: 10,
  };

  beforeEach(async () => {
    eventSpy = jasmine.createSpyObj('EventService', ['remove']);

    await TestBed.configureTestingModule({
      imports: [DeleteEventDialogComponent],
      providers: [
        { provide: EventService, useValue: eventSpy },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['success', 'error']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DeleteEventDialogComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('event', sampleEvent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('keeps dialog open on 409 has bookings and shows inline message', () => {
    eventSpy.remove.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, message: 'Event has bookings and cannot be deleted' },
          })
      )
    );
    let closed = false;
    component.closed.subscribe(() => (closed = true));

    component.confirm();

    expect(closed).toBeFalse();
    expect(component.errorMessage).toContain('Event has bookings');
  });

  it('emits deleted and closes on 204 success', () => {
    eventSpy.remove.and.returnValue(of(void 0));
    let deleted = false;
    let closed = false;
    component.deleted.subscribe(() => (deleted = true));
    component.closed.subscribe(() => (closed = true));

    component.confirm();

    expect(deleted).toBeTrue();
    expect(closed).toBeTrue();
  });
});
