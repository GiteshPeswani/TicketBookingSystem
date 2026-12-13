import { BookingItem } from '../../core/models/event.models';
import { getCancelState } from './cancel-rules';

describe('getCancelState', () => {
  const now = new Date('2027-06-01T12:00:00Z');
  const baseBooking: BookingItem = {
    id: 12,
    tickets: 2,
    totalPrice: 500,
    bookedAt: '2027-05-20T10:00:00',
    status: 'CONFIRMED',
    cancelledAt: null,
    canCancel: true,
    event: {
      id: 1,
      eventCode: 'CON-1',
      name: 'Concert',
      venue: 'Arena',
      category: 'CONCERT',
      dateTime: '2027-06-05T18:00:00',
    },
  };

  it('returns cancellable when canCancel is true and event is upcoming', () => {
    expect(getCancelState(baseBooking, now)).toEqual({ canCancel: true, reason: null });
  });

  it('returns already-cancelled when status is CANCELLED', () => {
    const cancelled: BookingItem = { ...baseBooking, status: 'CANCELLED', canCancel: false };
    expect(getCancelState(cancelled, now)).toEqual({
      canCancel: false,
      reason: 'already-cancelled',
    });
  });

  it('returns started when event has already started', () => {
    const started: BookingItem = {
      ...baseBooking,
      canCancel: false,
      event: { ...baseBooking.event, dateTime: '2027-06-01T12:00:00' },
    };
    expect(getCancelState(started, now)).toEqual({ canCancel: false, reason: 'started' });
  });

  it('never enables cancel when backend canCancel is false', () => {
    const backendBlocked: BookingItem = { ...baseBooking, canCancel: false };
    expect(getCancelState(backendBlocked, now).canCancel).toBeFalse();
  });
});
