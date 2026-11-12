// Date and time formatting, from Model B.

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parse = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const iso = (dt: Date) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;

export function dayLabel(date: string): string {
  const dt = parse(date);
  return `${DOW[dt.getDay()]} ${MON[dt.getMonth()]} ${dt.getDate()}`;
}

export function shortDate(date: string): string {
  const dt = parse(date);
  return `${MON[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
}

export function timeLabel(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

// Every date from start to end, inclusive.
export function datesBetween(start: string, end: string): string[] {
  const out: string[] = [];
  const dt = parse(start);
  const last = parse(end);
  while (dt <= last && out.length < 60) {
    out.push(iso(dt));
    dt.setDate(dt.getDate() + 1);
  }
  return out;
}
