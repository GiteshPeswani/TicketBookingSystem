import { localInputToUtcIso, utcIsoToLocalInput } from './event-date.utils';

describe('local <-> UTC event date conversion', () => {
  it('localInputToUtcIso returns yyyy-MM-ddTHH:mm:ss without Z', () => {
    const result = localInputToUtcIso('2027-06-15T18:30');
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/);
    expect(result.endsWith('Z')).toBeFalse();
  });

  it('round-trips localInput -> utcIso -> localInput', () => {
    const localInput = '2027-08-20T14:45';
    const utcIso = localInputToUtcIso(localInput);
    const roundTrip = utcIsoToLocalInput(utcIso);
    expect(roundTrip).toBe(localInput);
  });
});
