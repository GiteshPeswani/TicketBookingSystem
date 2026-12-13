import { User } from '../../core/models/auth.models';
import { Event } from '../../core/models/event.models';
import { hasStarted, isSoldOut } from './event-date.utils';

export type BookDisabledReason = 'sold-out' | 'started' | 'login-required' | null;

export interface BookState {
  canBook: boolean;
  reason: BookDisabledReason;
}

export function getBookState(event: Event, now: Date, user: User | null): BookState {
  if (hasStarted(event.dateTime, now)) {
    return { canBook: false, reason: 'started' };
  }
  if (isSoldOut(event)) {
    return { canBook: false, reason: 'sold-out' };
  }
  if (!user) {
    return { canBook: false, reason: 'login-required' };
  }
  return { canBook: true, reason: null };
}
