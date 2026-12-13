import { HALL_CAPACITY, autoPickBest, getTakenSeats } from './seat-layout';

describe('seat-layout utils', () => {
  it('getTakenSeats is deterministic for same input and differs across event ids', () => {
    const first = getTakenSeats(42, 50);
    const second = getTakenSeats(42, 50);
    const other = getTakenSeats(99, 50);

    expect(Array.from(first)).toEqual(Array.from(second));
    expect(Array.from(first)).not.toEqual(Array.from(other));
  });

  it('getTakenSeats respects seatsAvailable and clamps to 0..80', () => {
    expect(getTakenSeats(1, 55).size).toBe(HALL_CAPACITY - 55);
    expect(getTakenSeats(1, 120).size).toBe(0);
    expect(getTakenSeats(1, 0).size).toBe(HALL_CAPACITY);
  });

  it('autoPickBest picks adjacent central seats and never returns taken seats', () => {
    const taken = getTakenSeats(10, 60);
    const picked = autoPickBest(taken, 3);

    expect(picked.length).toBe(3);
    for (const id of picked) {
      expect(taken.has(id)).toBeFalse();
    }
    // Same row when adjacent seats exist
    expect(picked[0][0]).toBe(picked[1][0]);
    expect(picked[1][0]).toBe(picked[2][0]);
  });
});
