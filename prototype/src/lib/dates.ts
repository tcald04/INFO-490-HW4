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

export const addDays = (date: string, n: number) => {
  const dt = parse(date);
  dt.setDate(dt.getDate() + n);
  return iso(dt);
};

export const weekday = (date: string) => parse(date).getDay(); // 0 = Sunday

export const monthName = (date: string) => MON[parse(date).getMonth()];

const MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "June 2027", "June – July 2027", or "December 2027 – January 2028".
export function monthRange(first: string, last: string): string {
  const a = parse(first);
  const b = parse(last);
  const name = (d: Date) => MONTH_FULL[d.getMonth()];
  if (a.getFullYear() !== b.getFullYear()) return `${name(a)} ${a.getFullYear()} – ${name(b)} ${b.getFullYear()}`;
  if (a.getMonth() !== b.getMonth()) return `${name(a)} – ${name(b)} ${b.getFullYear()}`;
  return `${name(a)} ${a.getFullYear()}`;
}

export function longDayLabel(date: string): string {
  const dt = parse(date);
  return dt.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

export const fromMinutes = (mins: number) =>
  `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

// Shifts a time, staying within the same day (00:00 – 23:59).
export const addMinutes = (time: string, mins: number) =>
  fromMinutes(Math.min(23 * 60 + 59, Math.max(0, toMinutes(time) + mins)));

export const DEFAULT_DURATION = 60;

// "3:00 – 4:30 pm", or "11:00 am – 12:30 pm" when the halves differ.
export function rangeLabel(start: string, end: string): string {
  const a = timeLabel(start);
  const b = timeLabel(end);
  return a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} – ${b}` : `${a} – ${b}`;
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
