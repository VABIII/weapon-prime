export function cleanArtist(artist?: string) {
  return (artist ?? '').replace(' — The Signal', '');
}

export function formatEventDate(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString();
}

export function formatEventTime(time?: string) {
  if (!time) return '';
  const [h, m] = time.split(':');
  const hour = parseInt(h, 10);
  const ap = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${ap}`;
}
