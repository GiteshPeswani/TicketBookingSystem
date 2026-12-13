import { BookingItem } from '../../core/models/event.models';
import { hasStarted } from './event-date.utils';

export type CancelReason = 'already-cancelled' | 'started' | null;

export interface CancelState {
  canCancel: boolean;
  reason: CancelReason;
}

export function getCancelState(booking: BookingItem, now: Date = new Date()): CancelState {
  if (booking.status === 'CANCELLED') {
    return { canCancel: false, reason: 'already-cancelled' };
  }
  if (hasStarted(booking.event.dateTime, now)) {
    return { canCancel: false, reason: 'started' };
  }
  return { canCancel: booking.canCancel, reason: null };
}
