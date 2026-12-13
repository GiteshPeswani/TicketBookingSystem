import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { EventService } from '../../../core/events/event.service';
import { Event } from '../../../core/models/event.models';
import { ToastService } from '../../../shared/ui/toast.service';
import { EventFormModalComponent } from './event-form-modal.component';

describe('EventFormModalComponent', () => {
  let fixture: ComponentFixture<EventFormModalComponent>;
  let component: EventFormModalComponent;
  let eventSpy: jasmine.SpyObj<EventService>;

  beforeEach(async () => {
    eventSpy = jasmine.createSpyObj('EventService', ['create', 'update']);

    await TestBed.configureTestingModule({
      imports: [EventFormModalComponent],
      providers: [
        { provide: EventService, useValue: eventSpy },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['success', 'error']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EventFormModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('validates required fields, non-negative price, and integer seats', () => {
    component.form.patchValue({
      eventCode: '',
      name: '',
      venue: '',
      ticketPrice: -10,
      seatsAvailable: 1.5,
    });
    expect(component.form.invalid).toBeTrue();
    expect(component.form.get('ticketPrice')?.hasError('min')).toBeTrue();
  });

  it('auto-uppercases eventCode on blur and blocks double submit', () => {
    const subject = new Subject<Event>();
    eventSpy.create.and.returnValue(subject.asObservable());

    component.form.patchValue({
      eventCode: ' con-99 ',
      name: 'Show',
      venue: 'Arena',
      category: 'CONCERT',
      dateTime: '2027-08-10T18:00',
      ticketPrice: 100,
      seatsAvailable: 50,
    });
    component.onCodeBlur();
    expect(component.form.get('eventCode')?.value).toBe('CON-99');

    component.onSubmit();
    component.onSubmit();
    expect(eventSpy.create).toHaveBeenCalledTimes(1);
    expect(component.loading).toBeTrue();
    subject.complete();
  });

  it('maps 409 duplicate code inline on eventCode and 400 fieldErrors onto fields', () => {
    component.form.patchValue({
      eventCode: 'CON-1',
      name: 'Show',
      venue: 'Arena',
      category: 'CONCERT',
      dateTime: '2027-08-10T18:00',
      ticketPrice: 100,
      seatsAvailable: 50,
    });

    eventSpy.create.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: { status: 409, message: 'Event code CON-1 already exists' },
          })
      )
    );
    component.onSubmit();
    expect(component.form.get('eventCode')?.getError('server')).toBe('Event code CON-1 already exists');

    eventSpy.create.and.returnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: { status: 400, message: 'Validation failed', fieldErrors: { venue: 'Venue required' } },
          })
      )
    );
    component.onSubmit();
    expect(component.form.get('venue')?.getError('server')).toBe('Venue required');
  });

  it('pre-fills edit mode and warns on past date in create mode', () => {
    component.form.patchValue({ dateTime: '2020-01-01T10:00' });
    expect(component.pastDateWarning).toBeTrue();

    const existing: Event = {
      id: 5,
      eventCode: 'CON-5',
      name: 'Jazz',
      venue: 'Hall',
      category: 'CONCERT',
      dateTime: '2027-09-01T12:00:00',
      ticketPrice: 250,
      seatsAvailable: 40,
    };
    fixture.componentRef.setInput('event', existing);
    fixture.detectChanges();

    expect(component.form.get('eventCode')?.value).toBe('CON-5');
    expect(component.form.get('name')?.value).toBe('Jazz');
    expect(component.form.get('dateTime')?.value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
