import { Calendar, Camera, CameraOff, CheckCircle2, Clock, MapPin, QrCode, Users, UtensilsCrossed, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { extractError, verifyQrApi } from '../api/client';
import { formatFCFA } from '../lib/utils';
import { areaName, toAreaKind } from '../lib/areas';
import type { ApiOrder } from '../shared/apiContract';
import type { Reservation } from '../types';
import { PaymentActions, PaymentBadge } from './PaymentStatus';
import { Alert, Badge, Button, Chip, Input, SectionHeader } from './ui';
import { BookingAmountLines, BookingStateBadge, BookingStateNotice, PaymentDue } from '../features/booking/BookingStatus';

type BookingFilter = 'all' | 'upcoming' | 'completed' | 'cancelled';

export function BookingsView({
  reservations,
  syncing,
  cancelError,
  onDismissCancelError,
  onCancel,
  onShowPass,
  paymentBusyId,
  onPay,
  onRefreshPayment,
}: {
  reservations: Reservation[];
  syncing?: boolean;
  cancelError?: string;
  onDismissCancelError?: () => void;
  onCancel: (id: string) => void;
  onShowPass: (res: Reservation) => void;
  paymentBusyId: string | null;
  onPay: (res: Reservation) => void;
  onRefreshPayment: (res: Reservation) => void;
}) {
  const [filter, setFilter] = useState<BookingFilter>('all');

  const counts = {
    all: reservations.length,
    upcoming: reservations.filter((r) => r.status === 'upcoming').length,
    completed: reservations.filter((r) => r.status === 'completed').length,
    cancelled: reservations.filter((r) => r.status === 'cancelled').length,
  };

  const visible =
    filter === 'all' ? reservations : reservations.filter((r) => r.status === filter);

  return (
    <section className="mt-8">
      <SectionHeader
        level={1}
        title="Mes réservations"
        sub={syncing ? 'Synchronisation avec votre compte...' : 'Retrouvez vos séjours, tables et Pass QR'}
        action={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `Toutes (${counts.all})` },
                { id: 'upcoming', label: `À venir (${counts.upcoming})` },
                { id: 'completed', label: `Validées (${counts.completed})` },
                { id: 'cancelled', label: `Annulées (${counts.cancelled})` },
              ] as const
            ).map((tab) => (
              <Chip key={tab.id} active={filter === tab.id} onClick={() => setFilter(tab.id)}>
                {tab.label}
              </Chip>
            ))}
          </div>
        }
      />

      {cancelError ? (
        <Alert tone="danger" className="mb-4 justify-between">
          <span className="flex items-center gap-2">
            <XCircle size={15} className="shrink-0" /> {cancelError}
          </span>
          {onDismissCancelError ? (
            <Button variant="ghost" onClick={onDismissCancelError}>
              Fermer
            </Button>
          ) : null}
        </Alert>
      ) : null}

      {visible.length === 0 ? (
        <div className="rounded border border-line bg-canvas p-10 text-center text-sm text-ink-secondary">
          Aucune réservation dans cette catégorie.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visible.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded border border-line bg-surface transition-colors hover:border-line-strong"
            >
              <div className="flex flex-col lg:flex-row">
                {/* Venue Photo */}
                <div className="relative h-[180px] shrink-0 bg-canvas lg:h-auto lg:w-[230px]">
                  <img
                    src={item.venueImage}
                    alt={item.venueName}
                    className="size-full object-cover"
                  />
                  <span className="absolute top-3 left-3 rounded bg-espresso/90 px-2.5 py-1 text-[11px] font-bold text-white">
                    {item.kind === 'hotel' ? 'Hôtel' : 'Restaurant'}
                  </span>
                </div>

                {/* Middle Info */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold tracking-[-0.015em] text-ink">
                        {item.venueName}
                      </h2>
                      <BookingStateBadge reservation={item} />
                      <PaymentBadge reservation={item} />
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary">
                      <MapPin size={13} /> {item.venueCity}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={14} className="text-ink-muted" /> {item.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} className="text-ink-muted" /> {item.timeOrNights}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={14} className="text-ink-muted" /> {item.guests} pers.
                      </span>
                      {item.roomName || item.tableName || item.areaLabel ? (
                        <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                          <UtensilsCrossed size={13} className="text-ink-muted" />
                          {item.roomName || [item.areaLabel, item.tableName].filter(Boolean).join(' · ')}
                        </span>
                      ) : null}
                    </div>

                    {item.preOrderItems?.length ? (
                      <div className="mt-3 rounded bg-canvas px-3 py-2 text-xs text-ink-secondary">
                        <strong className="text-ink">Menu inclus :</strong>{' '}
                        {item.preOrderItems.map((p) => `${p.quantity} × ${p.name}`).join(', ')}
                      </div>
                    ) : null}
                  </div>

                  <BookingStateNotice reservation={item} />
                  <PaymentDue reservation={item}>
                    <PaymentActions
                      reservation={item}
                      busy={paymentBusyId === item.id}
                      onPay={onPay}
                      onRefresh={onRefreshPayment}
                    />
                  </PaymentDue>
                </div>

                {/* Right Ticket Stub */}
                <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-line-strong bg-canvas/60 p-5 lg:w-[230px] lg:flex-col lg:items-end lg:border-t-0 lg:border-l">
                  <div className="lg:text-right">
                    <div className="text-[11px] font-semibold text-ink-muted uppercase">Référence</div>
                    <div className="font-mono text-sm font-extrabold tracking-wider text-ink">
                      {item.code}
                    </div>
                    <div className="mt-1.5 text-base font-extrabold text-ink">
                      {item.amounts?.total || item.totalPrice
                        ? formatFCFA(item.amounts?.total || item.totalPrice || 0)
                        : 'Sur place'}
                    </div>
                    <BookingAmountLines reservation={item} className="mt-1 flex flex-col gap-0.5 text-xs text-ink-secondary lg:items-end" />
                  </div>

                  {item.status === 'upcoming' ? (
                    <div className="flex flex-wrap items-center gap-2 lg:w-full lg:flex-col">
                      <Button variant="secondary" block onClick={() => onShowPass(item)}>
                        <QrCode size={15} /> Voir le Pass QR
                      </Button>
                      <Button variant="danger" block onClick={() => onCancel(item.id)}>
                        Annuler
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

interface CheckResult {
  valid: boolean;
  code: string;
  venue: string;
  message: string;
  tableName?: string;
  /** Holder's initials from the server: compare with the person at the desk. */
  holder?: string;
  /** Server payment status (stays only). */
  payment?: string;
  totalPrice?: number;
  /** Server pre-order lines (tables, C3): "2 × Thieb, 1 × Bissap". */
  preOrder?: string;
}

function paymentLabel(status: string | undefined): string {
  if (status === 'completed') return 'Payé en ligne';
  if (status === 'pending') return 'Paiement en attente';
  if (status === 'failed') return 'Paiement échoué';
  if (status === 'refunded') return 'Remboursé';
  return 'À régler sur place';
}

/** Dining area of a table booking (VIP, private room), empty for the main room. */
function tableAreaLabel(reservation: object | undefined): string {
  const r = reservation as { area?: string | null; table?: { label?: string | null } } | undefined;
  const area = toAreaKind(r?.area);
  return area === 'main' ? '' : areaName(area, r?.table?.label);
}

function preOrderLabel(orders: ApiOrder[] | undefined): string | undefined {
  const lines = (orders ?? []).flatMap((o) => o.items ?? []);
  return lines.length ? lines.map((l) => `${l.quantity} × ${l.menu_item?.name ?? 'Plat'}`).join(', ') : undefined;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorCtor = new (opts: { formats: string[] }) => BarcodeDetectorLike;

/** Host/admin QR control: server-side verification + camera QR scanner with table & menu order readout. */
export function ProScannerView({
  onCheckedIn,
}: {
  /** @deprecated Ignored: the scanner only trusts the server (kept for existing callers). */
  reservations?: Reservation[];
  onCheckedIn: (code: string) => void;
}) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<CheckResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  }, []);

  /**
   * Only what GuestHub answers is shown (S4/C17): the QR content and the bookings stored on this
   * device are never trusted, they could be forged. The QR only carries the booking reference.
   */
  const verifyCode = useCallback(async (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;
    const parts = trimmed.toUpperCase().startsWith('STAYDINE|') ? trimmed.split('|') : [];
    const code = (parts[1] || trimmed).toUpperCase();

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await verifyQrApi(code);
      const r = res.reservation;
      const status = String(r?.status ?? '');
      const isHotel = res.kind === 'hotel';
      const kind = isHotel ? 'Séjour Hôtel' : 'Table Restaurant';
      const unit = isHotel
        ? [r?.room?.type, r?.room?.room_number ? `n° ${r.room.room_number}` : ''].filter(Boolean).join(' ')
        : [tableAreaLabel(r), r?.table?.table_number != null ? `Table ${r.table.table_number}` : '']
            .filter(Boolean)
            .join(' · ');
      setResult({
        valid: res.found && status !== 'cancelled' && status !== 'completed',
        code,
        venue: res.venue_name ? `${res.venue_name}, ${kind}` : kind,
        tableName: unit || undefined,
        holder: res.holder_initials ?? undefined,
        payment: isHotel ? paymentLabel(r?.payment?.status) : undefined,
        totalPrice: r?.total_price != null ? Number(r.total_price) : undefined,
        preOrder: isHotel ? undefined : preOrderLabel(r?.orders),
        message:
          status === 'cancelled'
            ? 'Réservation annulée'
            : status === 'completed'
              ? 'Déjà validée (Check-in effectué)'
              : 'Pass authentique, Vérifié',
      });
    } catch (err) {
      setError(extractError(err, 'Vérification impossible.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const startCamera = async () => {
    setError('');
    const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!navigator.mediaDevices?.getUserMedia || !Ctor) {
      setError(
        'Le scan QR par caméra nécessite Chrome/Edge récent. Vous pouvez saisir ou coller le code manuellement ci-dessous.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setError('Accès à la caméra refusé ou indisponible.');
    }
  };

  useEffect(() => {
    if (!cameraOpen || !videoRef.current || !streamRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video.play().catch(() => undefined);

    const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!Ctor) return;
    const detector = new Ctor({ formats: ['qr_code'] });

    const interval = window.setInterval(async () => {
      if (video.readyState < 2) return;
      try {
        const codes = await detector.detect(video);
        const value = codes[0]?.rawValue;
        if (value) {
          stopCamera();
          setInput(value);
          verifyCode(value);
        }
      } catch {
        // Ignore single-frame detection errors
      }
    }, 450);

    return () => {
      window.clearInterval(interval);
    };
  }, [cameraOpen, stopCamera, verifyCode]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    verifyCode(input);
  };

  const handleCheckIn = async (code: string) => {
    setLoading(true);
    setError('');
    try {
      await verifyQrApi(code, true);
      onCheckedIn(code);
      setResult((prev) => (prev ? { ...prev, valid: false, message: 'Check-in validé' } : null));
    } catch (err) {
      setError(extractError(err, 'Check-in impossible.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto my-10 max-w-[540px]">
      <h1 className="text-[22px] font-extrabold tracking-[-0.02em]">Espace Pro, Contrôle Pass QR</h1>
      <p className="mt-0.5 mb-5 text-sm text-ink-secondary">
        Scannez le QR code d’un client ou saisissez sa référence pour valider son check-in en un clic.
        Réservé aux comptes établissement connectés.
      </p>

      <div className="mb-4">
        {cameraOpen ? (
          <div className="overflow-hidden rounded border border-line bg-espresso">
            <video ref={videoRef} className="h-[260px] w-full object-cover" muted playsInline />
            <div className="flex items-center justify-between px-4 py-2.5 text-xs text-white">
              <span>Placez le Pass QR devant la caméra…</span>
              <Button variant="white" onClick={stopCamera}>
                <CameraOff size={14} /> Arrêter
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="linen" block onClick={startCamera}>
            <Camera size={16} /> Scanner un Pass QR avec la caméra
          </Button>
        )}
      </div>

      <form onSubmit={handleVerify} className="flex gap-2.5">
        <Input
          placeholder="Référence ou QR (ex. SD-RST-4821)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={loading}>
          {loading ? 'Vérification...' : 'Vérifier'}
        </Button>
      </form>

      {error ? (
        <Alert tone="danger" className="mt-5">
          <XCircle size={15} className="shrink-0" /> {error}
        </Alert>
      ) : null}

      {result ? (
        <div className="mt-5 rounded border border-line bg-surface p-[18px]">
          <Badge tone={result.valid || result.message === 'Check-in validé' ? 'ok' : 'danger'}>
            <CheckCircle2 size={14} /> {result.message}
          </Badge>
          <div className="mt-3 text-base font-bold">
            {result.code}, {result.venue}
          </div>
          <dl className="mt-1.5 flex flex-col gap-1 text-sm font-semibold text-ink-secondary">
            {result.holder ? (
              <div>
                Titulaire : <span className="text-ink">{result.holder}</span>
              </div>
            ) : null}
            {result.tableName ? (
              <div>
                Espace / Table : <span className="text-ink">{result.tableName}</span>
              </div>
            ) : null}
            {result.payment ? (
              <div>
                Paiement : <span className="text-ink">{result.payment}</span>
                {result.totalPrice ? <span className="text-ink"> · {formatFCFA(result.totalPrice)}</span> : null}
              </div>
            ) : null}
            {result.preOrder ? (
              <div>
                Pré-commande : <span className="text-ink">{result.preOrder}</span>
              </div>
            ) : null}
          </dl>
          {result.valid ? (
            <Button className="mt-3.5" disabled={loading} onClick={() => handleCheckIn(result.code)}>
              Valider le check-in
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
