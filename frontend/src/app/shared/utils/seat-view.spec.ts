import {
  formatSeatViewCaption,
  getAngleBucket,
  getDistanceBucket,
  getSeatView,
} from './seat-view';

describe('seat-view geometry', () => {
  it('center seat has rotateY near 0 and left/right seats have opposite signs', () => {
    const centerLeft = getSeatView(3, 5);
    const centerRight = getSeatView(3, 6);
    const farLeft = getSeatView(3, 1);
    const farRight = getSeatView(3, 10);

    expect(Math.abs(centerLeft.rotateY)).toBeLessThan(6);
    expect(Math.abs(centerRight.rotateY)).toBeLessThan(6);
    expect(farLeft.rotateY).toBeLessThan(0);
    expect(farRight.rotateY).toBeGreaterThan(0);
  });

  it('back row has smaller scale than front row and rotateY is clamped to +-35', () => {
    const front = getSeatView(0, 5);
    const back = getSeatView(7, 5);
    const extremeLeft = getSeatView(0, 1);
    const extremeRight = getSeatView(0, 10);

    expect(back.scale).toBeLessThan(front.scale);
    expect(extremeLeft.rotateY).toBeGreaterThanOrEqual(-35);
    expect(extremeRight.rotateY).toBeLessThanOrEqual(35);
    expect(front.rowsInFront).toBe(0);
    expect(back.rowsInFront).toBe(7);
  });

  it('computes distance and angle buckets and formats caption', () => {
    expect(getDistanceBucket(0)).toBe('Front');
    expect(getDistanceBucket(1)).toBe('Front');
    expect(getDistanceBucket(2)).toBe('Middle');
    expect(getDistanceBucket(4)).toBe('Middle');
    expect(getDistanceBucket(5)).toBe('Back');

    expect(getAngleBucket(0)).toBe('Centered');
    expect(getAngleBucket(-10)).toBe('Slight left');
    expect(getAngleBucket(10)).toBe('Slight right');
    expect(getAngleBucket(25)).toBe('Wide angle');

    const metrics = getSeatView(3, 6);
    const caption = formatSeatViewCaption('D', 6, metrics);
    expect(caption).toContain('Row D, Seat 6');
    expect(caption).toContain('3 rows from the screen');
  });
});
