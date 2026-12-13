export type Category = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';

export interface Event {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingResponse {
  id: number;
  eventId: number;
  eventName: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
}

export interface EventSummary {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
}

export interface BookingItem {
  id: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  cancelledAt: string | null;
  canCancel: boolean;
  event: EventSummary;
}

export interface EventRequest {
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface AddSeatsRequest {
  seats: number;
}
