import type { ApiOpening } from '../shared/apiContract';

const WEEK_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
};

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Bookable times for a date, from the restaurant's real opening hours: every 30 min,
 * up to 1 h before closing. For today, only times at least 30 min from now.
 * Empty when the hours are unknown or the restaurant is closed that day.
 */
export function slotsForDate(opening: ApiOpening[], dateISO: string, now = new Date()): string[] {
  const date = new Date(`${dateISO}T00:00:00`);
  if (Number.isNaN(date.getTime())) return [];
  const day = opening.find((o) => o.day === WEEK_DAYS[date.getDay()]);
  if (!day || day.is_closed || !day.open_time || !day.close_time) return [];

  const start = toMinutes(day.open_time);
  let end = toMinutes(day.close_time);
  if (end <= start) end += 24 * 60; // closes after midnight

  const isToday = dateISO === `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const earliest = isToday ? now.getHours() * 60 + now.getMinutes() + 30 : 0;

  const slots: string[] = [];
  for (let t = Math.ceil(start / 30) * 30; t <= end - 60 && t < 24 * 60; t += 30) {
    if (t >= earliest) slots.push(`${pad(Math.floor(t / 60))}:${pad(t % 60)}`);
  }
  return slots;
}
