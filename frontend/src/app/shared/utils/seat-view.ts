export interface SeatLayoutConfig {
  rows: number;
  cols: number;
  aisleAfterCol: number;
}

export interface SeatViewMetrics {
  scale: number;
  translateX: number;
  translateY: number;
  rotateY: number;
  rotateX: number;
  distance: number;
  rowsInFront: number;
}

export type DistanceBucket = 'Front' | 'Middle' | 'Back';
export type AngleBucket = 'Centered' | 'Slight left' | 'Slight right' | 'Wide angle';

const DEFAULT_LAYOUT: SeatLayoutConfig = { rows: 8, cols: 10, aisleAfterCol: 5 };

export function getSeatView(
  rowIndex: number,
  col: number,
  layout: SeatLayoutConfig = DEFAULT_LAYOUT
): SeatViewMetrics {
  const baseDistance = 3.2;
  const rowSpacing = 1.1;
  const distance = baseDistance + rowIndex * rowSpacing;

  const centerCol = (layout.cols + 1) / 2;
  const aisleShift = col <= layout.aisleAfterCol ? -0.15 : 0.15;
  const horizontalOffset = (col - centerCol) * 0.9 + aisleShift;

  const rawAngle = (Math.atan(horizontalOffset / distance) * 180) / Math.PI;
  const rotateY = Math.max(-35, Math.min(35, rawAngle));
  const scale = baseDistance / distance;
  const rotateX = Math.max(1, 10 - rowIndex * 1.2);
  const translateX = -horizontalOffset * 18;
  const translateY = rowIndex * 4;

  return {
    scale,
    translateX,
    translateY,
    rotateY,
    rotateX,
    distance,
    rowsInFront: Math.max(0, rowIndex),
  };
}

export function getDistanceBucket(rowIndex: number): DistanceBucket {
  if (rowIndex <= 1) return 'Front';
  if (rowIndex <= 4) return 'Middle';
  return 'Back';
}

export function getAngleBucket(rotateY: number): AngleBucket {
  if (Math.abs(rotateY) <= 6) return 'Centered';
  if (Math.abs(rotateY) >= 18) return 'Wide angle';
  return rotateY < 0 ? 'Slight left' : 'Slight right';
}

export function formatSeatViewCaption(row: string, col: number, metrics: SeatViewMetrics): string {
  const rowWord = metrics.rowsInFront === 1 ? 'row' : 'rows';
  const angle = getAngleBucket(metrics.rotateY);
  const angleLabel = angle === 'Centered' ? 'Centered' : `${angle} angle`;
  return `Row ${row}, Seat ${col} · ${metrics.rowsInFront} ${rowWord} from the screen · ${angleLabel}`;
}
