import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { EventService } from '../../core/events/event.service';
import { Event } from '../../core/models/event.models';
import { AdminEventsStore } from './admin-events.store';

describe('AdminEventsStore', () => {
  let store: AdminEventsStore;
  let eventSpy: jasmine.SpyObj<EventService>;

  const sampleEvent: Event = {
    id: 1,
    eventCode: 'CON-1',
    name: 'Concert',
    venue: 'Arena',
    category: 'CONCERT',
    dateTime: '2027-07-01T18:00:00',
    ticketPrice: 500,
    seatsAvailable: 20,
  };

  beforeEach(() => {
    eventSpy = jasmine.createSpyObj('EventService', ['list']);
    eventSpy.list.and.returnValue(
      of({ content: [sampleEvent], page: 0, size: 10, totalElements: 1, totalPages: 1 })
    );

    TestBed.configureTestingModule({
      providers: [AdminEventsStore, { provide: EventService, useValue: eventSpy }],
    });
    store = TestBed.inject(AdminEventsStore);
  });

  it('loads upcoming events and refreshes on demand', () => {
    store.load();
    expect(eventSpy.list).toHaveBeenCalledWith(0, 10);
    expect(store.items().length).toBe(1);

    store.refresh();
    expect(eventSpy.list).toHaveBeenCalledTimes(2);
  });

  it('steps back a page when last item on page > 0 is deleted', () => {
    eventSpy.list.and.returnValue(
      of({ content: [sampleEvent], page: 1, size: 10, totalElements: 11, totalPages: 2 })
    );
    store.setPage(1);
    eventSpy.list.calls.reset();

    store.handleDeleted();
    expect(store.page()).toBe(0);
    expect(eventSpy.list).toHaveBeenCalledWith(0, 10);
  });
});
