import { AlertTriangle, Camera, CameraOff, CheckCircle2, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { verifyQrApi } from '../../api/client';
import { Alert, Badge, Button, Input } from '../../components/ui';
import { areaName, toAreaKind } from '../../lib/areas';
import { formatFCFA } from '../../lib/utils';
import {
  RESERVATION_STATUS_LABELS,
  toApiError,
  type ApiOrder,
  type ApiReservationStatus,
  type ApiVerifyResponse,
} from '../../shared/apiContract';
import type { Reservation } from '../../types';

type Tone = 'ok' | 'warning' | 'danger' | 'subtle';

interface CheckResult {
  code: string;
  status: ApiReservationStatus | null;
  venue: string;
  tableName?: string;
  /** Holder's initials from the server: compare with the person at the desk. */
  holder?: string;
  /** Server payment status (stays only). */
  payment?: string;
  totalPrice?: number;
  paidOnline?: number;
  dueOnSite?: number;
  /** Server pre-order lines (tables, C3): "2 × Thieb, 1 × Bissap". */
  preOrder?: string;
}

/** What the host sees for each status, and whether the check-in can be done. */
const VERDICT: Record<ApiReservationStatus, { tone: Tone; message: string }> = {
  confirmed: { tone: 'ok', message: 'Pass authentique, réservation confirmée' },
  completed: { tone: 'subtle', message: 'Déjà validée (check-in effectué)' },
  payment_pending: { tone: 'warning', message: 'Paiement en ligne non reçu : check-in impossible.' },
  availability_checked: { tone: 'warning', message: 'Réservation pas encore confirmée : check-in impossible.' },
  pending: { tone: 'warning', message: 'Réservation pas encore confirmée : check-in impossible.' },
  cancelled: { tone: 'danger', message: 'Réservation annulée : check-in impossible.' },
  no_show: { tone: 'danger', message: 'Client noté non présenté : check-in impossible.' },
};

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

const positive = (v: unknown) => (Number(v) > 0 ? Number(v) : undefined);

function toResult(code: string, res: ApiVerifyResponse): CheckResult {
  const r = res.reservation;
  const isHotel = res.kind === 'hotel';
  const kind = isHotel ? 'Séjour Hôtel' : 'Table Restaurant';
  const unit = isHotel
    ? [r?.room?.type, r?.room?.room_number ? `n° ${r.room.room_number}` : ''].filter(Boolean).join(' ')
    : [tableAreaLabel(r), r?.table?.table_number != null ? `Table ${r.table.table_number}` : ''].filter(Boolean).join(' · ');
  const status = r?.status && r.status in VERDICT ? r.status : null;
  return {
    code,
    status,
    venue: res.venue_name ? `${res.venue_name}, ${kind}` : kind,
    tableName: unit || undefined,
    holder: res.holder_initials ?? undefined,
    payment: isHotel ? paymentLabel(r?.payment?.status) : undefined,
    totalPrice: positive(r?.amount_total) ?? positive(r?.total_price),
    paidOnline: positive(r?.amount_paid_online),
    dueOnSite: positive(r?.amount_due_on_site),
    preOrder: isHotel ? undefined : preOrderLabel(r?.orders),
  };
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorCtor = new (opts: { formats: string[] }) => BarcodeDetectorLike;

/** A refusal the host can act on (409: not paid / not confirmed / already used) vs. a real error. */
interface ScanError {
  message: string;
  tone: 'warning' | 'danger';
}

function toScanError(err: unknown, fallback: string): ScanError {
  const apiError = toApiError(err, fallback);
  return { message: apiError.message, tone: apiError.kind === 'conflict' ? 'warning' : 'danger' };
}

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
  const [error, setError] = useState<ScanError | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);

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
    setError(null);
    setResult(null);
    setCheckedIn(false);
    try {
      setResult(toResult(code, await verifyQrApi(code)));
    } catch (err) {
      setError(toScanError(err, 'Vérification impossible.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const startCamera = async () => {
    setError(null);
    const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
    if (!navigator.mediaDevices?.getUserMedia || !Ctor) {
      setError({
        message: 'Le scan QR par caméra nécessite Chrome/Edge récent. Vous pouvez saisir ou coller le code manuellement ci-dessous.',
        tone: 'danger',
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setError({ message: 'Accès à la caméra refusé ou indisponible.', tone: 'danger' });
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
    setError(null);
    try {
      await verifyQrApi(code, true);
      onCheckedIn(code);
      setCheckedIn(true);
      setResult((prev) => (prev ? { ...prev, status: 'completed' } : null));
    } catch (err) {
      setError(toScanError(err, 'Check-in impossible.'));
    } finally {
      setLoading(false);
    }
  };

  const verdict = result?.status ? VERDICT[result.status] : null;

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
        <Alert tone={error.tone} className="mt-5">
          {error.tone === 'warning' ? <AlertTriangle size={15} className="shrink-0" /> : <XCircle size={15} className="shrink-0" />}
          {error.message}
        </Alert>
      ) : null}

      {result ? (
        <div className="mt-5 rounded border border-line bg-surface p-[18px]">
          <div className="flex flex-wrap items-center gap-2">
            {result.status ? (
              <Badge tone={verdict?.tone ?? 'subtle'}>{RESERVATION_STATUS_LABELS[result.status]}</Badge>
            ) : null}
            {checkedIn ? (
              <Badge tone="ok">
                <CheckCircle2 size={14} /> Check-in validé
              </Badge>
            ) : null}
          </div>
          {verdict && !checkedIn ? (
            <Alert tone={verdict.tone} className="mt-3">
              {verdict.tone === 'ok' ? (
                <CheckCircle2 size={15} className="shrink-0" />
              ) : verdict.tone === 'warning' ? (
                <AlertTriangle size={15} className="shrink-0" />
              ) : (
                <XCircle size={15} className="shrink-0" />
              )}
              {verdict.message}
            </Alert>
          ) : null}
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
            {result.paidOnline ? (
              <div>
                Payé en ligne : <span className="text-ink">{formatFCFA(result.paidOnline)}</span>
              </div>
            ) : null}
            {result.dueOnSite ? (
              <div>
                À régler sur place : <span className="text-ink">{formatFCFA(result.dueOnSite)}</span>
              </div>
            ) : null}
            {result.preOrder ? (
              <div>
                Pré-commande : <span className="text-ink">{result.preOrder}</span>
              </div>
            ) : null}
          </dl>
          {(result.status === 'confirmed' || result.status === null) && !checkedIn ? (
            <Button className="mt-3.5" disabled={loading} onClick={() => handleCheckIn(result.code)}>
              Valider le check-in
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
