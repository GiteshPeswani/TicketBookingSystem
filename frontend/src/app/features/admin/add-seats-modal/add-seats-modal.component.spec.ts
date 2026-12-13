import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EventService } from '../../../core/events/event.service';
import { Event } from '../../../core/models/event.models';
import { ToastService } from '../../../shared/ui/toast.service';
import { AddSeatsModalComponent } from './add-seats-modal.component';

describe('AddSeatsModalComponent', () => {
  let fixture: ComponentFixture<AddSeatsModalComponent>;
  let component: AddSeatsModalComponent;
  let eventSpy: jasmine.SpyObj<EventService>;

  const sampleEvent: Event = {
    id: 3,
    eventCode: 'CON-3',
    name: 'Show',
    venue: 'Arena',
    category: 'CONCERT',
    dateTime: '2027-08-01T18:00:00',
    ticketPrice: 100,
    seatsAvailable: 10,
  };

  beforeEach(async () => {
    eventSpy = jasmine.createSpyObj('EventService', ['addSeats']);

    await TestBed.configureTestingModule({
      imports: [AddSeatsModalComponent],
      providers: [
        { provide: EventService, useValue: eventSpy },
        { provide: ToastService, useValue: jasmine.createSpyObj('ToastService', ['success', 'error']) },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AddSeatsModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('event', sampleEvent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  it('rejects 0, negative, and decimal seats', () => {
    component.form.patchValue({ seats: 0 });
    expect(component.form.invalid).toBeTrue();

    component.form.patchValue({ seats: -5 });
    expect(component.form.invalid).toBeTrue();

    component.form.patchValue({ seats: 1.5 });
    expect(component.form.invalid).toBeTrue();
  });

  it('shows new total preview and calls EventService.addSeats', () => {
    component.form.patchValue({ seats: 5 });
    expect(component.newTotalPreview()).toBe(15);

    eventSpy.addSeats.and.returnValue(of({ ...sampleEvent, seatsAvailable: 15 }));
    component.onSubmit();

    expect(eventSpy.addSeats).toHaveBeenCalledWith(3, 5);
  });
});
