// Side-by-side layout for overlapping calendar blocks (like Apple Calendar's day view).
// Blocks that overlap, directly or through a chain, form a cluster that shares the width:
// each takes the first column free at its start, and widens into columns to its right
// that stay free for its whole duration.

export interface Span {
  id: string;
  start: number; // minutes since midnight
  end: number;
}

export interface Placement {
  col: number; // 0-based column
  cols: number; // columns in its cluster
  span: number; // columns it covers
}

export function layoutColumns(items: Span[]): Map<string, Placement> {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const out = new Map<string, Placement>();
  let cluster: { item: Span; col: number }[] = [];
  let columnEnds: number[] = [];
  let clusterEnd = -1;

  const finish = () => {
    const cols = columnEnds.length;
    for (const { item, col } of cluster) {
      let span = 1;
      while (
        col + span < cols &&
        !cluster.some((o) => o.col === col + span && o.item.start < item.end && item.start < o.item.end)
      ) {
        span++;
      }
      out.set(item.id, { col, cols, span });
    }
    cluster = [];
    columnEnds = [];
  };

  for (const item of sorted) {
    if (item.start >= clusterEnd) finish();
    let col = columnEnds.findIndex((end) => end <= item.start);
    if (col === -1) {
      col = columnEnds.length;
      columnEnds.push(item.end);
    } else {
      columnEnds[col] = item.end;
    }
    cluster.push({ item, col });
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  finish();
  return out;
}
