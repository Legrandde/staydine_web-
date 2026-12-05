import { CalendarX2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toApiId } from '../../api/client';
import { fetchRoomCalendar } from '../../api/spaces';
import type { DateRange } from '../../shared/apiContract';

const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/**
 * Real-time check of the chosen room before booking: warns when the dates hit a booking or a
 * closure (GET rooms/{id}/availability). The server still decides at booking time.
 */
export function RoomAvailabilityNotice({ roomId, checkIn, checkOut }: { roomId?: string; checkIn: string; checkOut: string }) {
  const apiId = roomId ? toApiId(roomId) : null;
  const [clash, setClash] = useState<DateRange | null>(null);

  useEffect(() => {
    if (apiId === null || !checkIn || checkOut <= checkIn) return;
    let active = true;
    fetchRoomCalendar(apiId, checkIn, checkOut)
      .then((cal) => active && setClash(cal.unavailable.find((r) => r.from < checkOut && r.to > checkIn) ?? null))
      .catch(() => active && setClash(null));
    return () => {
      active = false;
    };
  }, [apiId, checkIn, checkOut]);

  if (!clash) return null;
  return (
    <p role="status" className="mb-3 flex items-start gap-2 rounded-lg bg-danger-soft p-3 text-[13px] text-danger">
      <CalendarX2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
      Cette chambre n’est pas disponible du {fmt(clash.from)} au {fmt(clash.to)}. Choisissez d’autres dates ou une autre chambre.
    </p>
  );
}
