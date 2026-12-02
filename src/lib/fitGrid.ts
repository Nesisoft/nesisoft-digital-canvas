/**
 * Grids sized to what they hold. Most lists on the site come from /admin, so
 * a grid built for four items can end up showing one or two, with empty
 * columns beside them, or five, with one left on a row of its own. This
 * picks the columns from the number of items and settles the last row.
 *
 *   const grid = fitGrid(items.length, { sm: 2, lg: 3 });
 *   <div className={cn("grid gap-6", grid.columns)}>
 *     {items.map((item, i) => <Card className={grid.item(i)} … />)}
 *   </div>
 *
 * - Never more columns than items: two cards share the row instead of
 *   sitting in the first half of a four-column grid.
 * - The last row, when it isn't full:
 *     "center"  cards keep their width and sit in the middle (the default);
 *     "fill"    items widen to fill it, for bordered tiles whose empty cells
 *               would otherwise show as blank boxes;
 *     "start"   left as it is, for a sequence read in order (numbered steps).
 *
 * Each item spans two tracks of a grid twice as wide, so an item can start
 * half a column in (centring an odd row) or take one and a half columns
 * (two items filling a row of three). The classes are built here, so
 * tailwind.config.ts safelists them; keep the two in step.
 */

export type Breakpoint = "base" | "sm" | "md" | "lg" | "xl";
export type Columns = Partial<Record<Breakpoint, number>>;
export type LastRow = "center" | "fill" | "start";

const BREAKPOINTS: Breakpoint[] = ["base", "sm", "md", "lg", "xl"];
/** The most columns a grid can have (the safelist covers up to 12 tracks). */
export const MAX_COLUMNS = 6;

const prefix = (bp: Breakpoint) => (bp === "base" ? "" : `${bp}:`);

/** Classes per breakpoint, written only where the value changes. */
function responsive(values: Record<Breakpoint, string>, base: string): string {
  const out: string[] = [];
  let previous = base;
  for (const bp of BREAKPOINTS) {
    const value = values[bp];
    if (value !== previous) out.push(`${prefix(bp)}${value}`);
    previous = value;
  }
  return out.join(" ");
}

export function fitGrid(count: number, columns: Columns, lastRow: LastRow = "center") {
  const n = Math.max(count, 1);
  const cols = {} as Record<Breakpoint, number>;
  let current = 1;
  for (const bp of BREAKPOINTS) {
    current = columns[bp] ?? current;
    cols[bp] = Math.max(1, Math.min(current, n, MAX_COLUMNS));
  }

  const gridCols = {} as Record<Breakpoint, string>;
  for (const bp of BREAKPOINTS) gridCols[bp] = `grid-cols-${cols[bp] * 2}`;

  /** Where item i starts and how many tracks it spans at one breakpoint. */
  function place(i: number, c: number): { start: string; span: number } {
    const orphans = n % c;
    const firstOrphan = n - orphans;
    if (!orphans || i < firstOrphan || lastRow === "start") return { start: "auto", span: 2 };
    if (lastRow === "center") {
      return { start: i === firstOrphan ? String(c - orphans + 1) : "auto", span: 2 };
    }
    // fill: share the row evenly when the tracks divide, else the last one takes the rest.
    if ((2 * c) % orphans === 0) return { start: "auto", span: (2 * c) / orphans };
    return { start: "auto", span: i === n - 1 ? 2 * (c - orphans + 1) : 2 };
  }

  return {
    /** grid-cols classes for the container (add `grid` and the gap yourself). */
    columns: responsive(gridCols, ""),
    /** The span and start classes for item `i`. */
    item(i: number): string {
      const spans = {} as Record<Breakpoint, string>;
      const starts = {} as Record<Breakpoint, string>;
      for (const bp of BREAKPOINTS) {
        const { start, span } = place(i, cols[bp]);
        spans[bp] = `col-span-${span}`;
        starts[bp] = `col-start-${start}`;
      }
      return [responsive(spans, ""), responsive(starts, "col-start-auto")].filter(Boolean).join(" ");
    },
  };
}

/**
 * Columns for `count` items that leave the fewest gaps in the last row: up
 * to `max`, but no fewer than `min` (one fewer than `max` unless given)
 * once there are more items than `max`: five tiles in rows of three and two
 * rather than four and one. Ties go to more columns.
 */
export function balancedColumns(count: number, max: number, min = Math.max(2, max - 1)): number {
  if (count <= max) return Math.max(count, 1);
  let best = max;
  let bestEmpty = (max - (count % max)) % max;
  for (let c = max - 1; c >= min; c--) {
    const empty = (c - (count % c)) % c;
    if (empty < bestEmpty) {
      best = c;
      bestEmpty = empty;
    }
  }
  return best;
}
