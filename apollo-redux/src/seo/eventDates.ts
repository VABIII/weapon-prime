/** Event still on calendar (today or later). */
export function isFutureEventDate(iso?: string): boolean {
  if (!iso) return false;
  const endOfDay = new Date(iso + 'T23:59:59');
  return endOfDay >= startOfToday();
}

export function isTodayEventDate(iso?: string): boolean {
  if (!iso) return false;
  const d = new Date(iso + 'T12:00:00');
  return d.toDateString() === startOfToday().toDateString();
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}
