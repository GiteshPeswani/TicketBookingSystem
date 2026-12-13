export const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export const SEATS_PER_ROW = 10;
export const AISLE_AFTER_COL = 5;
export const HALL_CAPACITY = 80;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTakenSeats(eventId: number, seatsAvailable: number): Set<string> {
  const takenCount = Math.min(HALL_CAPACITY, Math.max(0, HALL_CAPACITY - seatsAvailable));
  if (takenCount === 0) {
    return new Set();
  }

  const allSeats: string[] = [];
  for (const row of SEAT_ROWS) {
    for (let col = 1; col <= SEATS_PER_ROW; col++) {
      allSeats.push(`${row}${col}`);
    }
  }

  const rand = mulberry32(eventId);
  for (let i = allSeats.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [allSeats[i], allSeats[j]] = [allSeats[j], allSeats[i]];
  }

  return new Set(allSeats.slice(0, takenCount));
}

export function autoPickBest(taken: Set<string>, count: number): string[] {
  if (count <= 0) return [];
  const rowPriority = ['D', 'E', 'C', 'F', 'B', 'G', 'A', 'H'];
  const centerCol = 5.5;

  // Prefer contiguous adjacent seats in the most central row.
  for (const row of rowPriority) {
    let bestBlock: string[] | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let start = 1; start <= SEATS_PER_ROW - count + 1; start++) {
      const block: string[] = [];
      let valid = true;
      let distSum = 0;
      for (let offset = 0; offset < count; offset++) {
        const col = start + offset;
        const id = `${row}${col}`;
        if (taken.has(id)) {
          valid = false;
          break;
        }
        block.push(id);
        distSum += Math.abs(col - centerCol);
      }
      if (valid && distSum < bestScore) {
        bestScore = distSum;
        bestBlock = block;
      }
    }

    if (bestBlock) {
      return bestBlock;
    }
  }

  // Fallback: pick individual best available seats from center outward.
  const candidates: { id: string; score: number }[] = [];
  rowPriority.forEach((row, rIdx) => {
    for (let col = 1; col <= SEATS_PER_ROW; col++) {
      const id = `${row}${col}`;
      if (!taken.has(id)) {
        candidates.push({ id, score: rIdx * 10 + Math.abs(col - centerCol) });
      }
    }
  });
  candidates.sort((a, b) => a.score - b.score);
  return candidates.slice(0, count).map((c) => c.id);
}

export function parseSeatId(seatId: string): { row: string; rowIndex: number; col: number } {
  const row = seatId.charAt(0);
  const rowIndex = SEAT_ROWS.indexOf(row as (typeof SEAT_ROWS)[number]);
  const col = Number(seatId.slice(1));
  return { row, rowIndex, col };
}
