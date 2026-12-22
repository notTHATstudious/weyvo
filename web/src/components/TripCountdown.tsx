import { Link } from 'react-router-dom';
import { planLink } from '../atlas';

const KEY = 'weyvo-next-trip';

/** Remembers the last planned trip on this device only, so Maps can count down to it. */
export function saveNextTrip(to: unknown, depart: unknown) {
  if (typeof to !== 'string' || !to.trim() || typeof depart !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(depart)) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ to: to.slice(0, 80), depart }));
  } catch {
    /* storage unavailable */
  }
}

function nextTrip(): { to: string; depart: string; days: number } | null {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { to: string; depart: string } | null;
    if (!t) return null;
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((Date.parse(t.depart) - today) / 86_400_000);
    return days >= 0 ? { ...t, days } : null;
  } catch {
    return null;
  }
}

export function TripCountdown() {
  const t = nextTrip();
  if (!t) return null;
  const when = t.days === 0 ? 'today' : t.days === 1 ? 'tomorrow' : `in ${t.days} days`;
  return (
    <Link to={planLink({ to: t.to, depart: t.depart })} className="countdown">
      <span><strong>{t.to} {when}</strong><small>Open your plan</small></span><span aria-hidden="true" style={{ fontSize: 22 }}>›</span>
    </Link>
  );
}
