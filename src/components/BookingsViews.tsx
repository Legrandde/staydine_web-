import { Calendar, Camera, CameraOff, CheckCircle2, QrCode, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { extractError, verifyQrApi } from '../api/client';
import { formatFCFA } from '../lib/utils';
import type { Reservation } from '../types';
import { PaymentActions, PaymentBadge } from './PaymentStatus';
import { Alert, Badge, Button, CardGrid, Input, SectionHeader } from './ui';
import { CardBody, CardFooter, CardMeta, CardShell, CardTitle, PriceValue } from './VenueCards';

const STATUS_LABEL: Record<Reservation['status'], string> = {
  upcoming: 'À venir',
  completed: 'Check-in validé',
  cancelled: 'Annulée',
};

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
  return (
    <section className="mt-10">
      <SectionHeader
        level={1}
        title="Mes réservations"
        sub={syncing ? 'Synchronisation avec votre compte...' : 'Vos séjours, tables et Pass QR'}
      />

      {cancelError ? (
        <Alert tone="danger" className="mb-4 justify-between">
          <span className="flex items-center gap-2">
            <XCircle size={15} className="shrink-0" /> {cancelError}
          </span>
          {onDismissCancelError ? (
            <Button variant="ghost" size="xs" onClick={onDismissCancelError}>
              Fermer
            </Button>
          ) : null}
        </Alert>
      ) : null}

      {reservations.length === 0 ? (
        <div className="rounded-xl border border-line bg-canvas p-8 text-center text-sm text-ink-secondary">
          Aucune réservation enregistrée pour le moment.
        </div>
      ) : (
        <CardGrid>
          {reservations.map((item) => (
            <CardShell key={item.id}>
              <CardBody>
                <div className="flex items-center justify-between">
                  <Badge tone="subtle">{item.kind === 'hotel' ? 'Hôtel' : 'Restaurant'}</Badge>
                  <span className="text-xs font-bold text-ink-muted">{item.code}</span>
                </div>
                <CardTitle className="mt-1.5">{item.venueName}</CardTitle>
                <CardMeta>
                  <Calendar size={13} /> {item.dateLabel}, {item.timeOrNights}, {item.guests} pers.
                </CardMeta>
                {item.totalPrice ? <PriceValue className="mt-1">{formatFCFA(item.totalPrice)}</PriceValue> : null}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge tone={item.status === 'cancelled' ? 'danger' : 'ok'}>{STATUS_LABEL[item.status]}</Badge>
                  <PaymentBadge reservation={item} />
                </div>
                <PaymentActions
                  reservation={item}
                  busy={paymentBusyId === item.id}
                  onPay={onPay}
                  onRefresh={onRefreshPayment}
                  className="mt-3"
                />
                {item.status === 'upcoming' ? (
                  <CardFooter>
                    <Button variant="danger" onClick={() => onCancel(item.id)}>
                      Annuler
                    </Button>
                    <Button variant="secondary" onClick={() => onShowPass(item)}>
                      <QrCode size={15} /> Pass QR
                    </Button>
                  </CardFooter>
                ) : null}
              </CardBody>
            </CardShell>
          ))}
        </CardGrid>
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
  orderLines?: string[];
  totalPrice?: number;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

type BarcodeDetectorCtor = new (opts: { formats: string[] }) => BarcodeDetectorLike;

/** Host/admin QR control: server-side verification + camera QR scanner with table & menu order readout. */
export function ProScannerView({
  reservations = [],
  onCheckedIn,
}: {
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

  const verifyCode = useCallback(
    async (rawInput: string) => {
      const trimmed = rawInput.trim();
      if (!trimmed) return;
      const parts = trimmed.toUpperCase().startsWith('STAYDINE|') ? trimmed.split('|') : [];
      const code = (parts[1] || trimmed).toUpperCase();
      const qrTable = parts[7] || undefined;
      const qrOrderLines = parts[8]
        ? parts[8]
            .split(';')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

      const matchedLocal = reservations.find((r) => r.code.toUpperCase() === code);
      const localOrderLines = matchedLocal?.preOrderItems?.map(
        (i) => `${i.quantity}x ${i.name} (${formatFCFA(i.price * i.quantity)})`
      );
      const tableName = qrTable || matchedLocal?.tableName || matchedLocal?.roomName;
      const orderLines = localOrderLines?.length ? localOrderLines : qrOrderLines;

      setLoading(true);
      setError('');
      setResult(null);
      try {
        const res = await verifyQrApi(code);
        const status = String(res.reservation?.status ?? '');
        const kind = res.kind === 'hotel' ? 'Séjour Hôtel' : 'Table Restaurant';
        setResult({
          valid: res.found && status !== 'cancelled' && status !== 'completed',
          code,
          venue: res.venue_name ? `${res.venue_name}, ${kind}` : kind,
          tableName,
          orderLines,
          totalPrice: matchedLocal?.totalPrice,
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
    },
    [reservations]
  );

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
          <div className="overflow-hidden rounded-xl border border-line bg-espresso">
            <video ref={videoRef} className="h-[260px] w-full object-cover" muted playsInline />
            <div className="flex items-center justify-between px-4 py-2.5 text-xs text-white">
              <span>Placez le Pass QR devant la caméra…</span>
              <Button variant="white" size="xs" onClick={stopCamera}>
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
        <div className="mt-5 rounded-xl border border-line bg-surface p-[18px]">
          <Badge tone={result.valid || result.message === 'Check-in validé' ? 'ok' : 'danger'}>
            <CheckCircle2 size={14} /> {result.message}
          </Badge>
          <div className="mt-3 text-base font-bold">
            {result.code}, {result.venue}
          </div>
          {result.tableName ? (
            <div className="mt-1.5 text-sm font-semibold text-ink-secondary">
              Espace / Table : <span className="text-ink">{result.tableName}</span>
            </div>
          ) : null}
          {result.orderLines?.length ? (
            <div className="mt-3 rounded-lg border border-line bg-canvas p-3">
              <div className="mb-1.5 text-xs font-bold text-ink">Commande client à préparer</div>
              <ul className="flex flex-col gap-1 text-xs text-ink-secondary">
                {result.orderLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {result.totalPrice ? (
                <div className="mt-2 border-t border-line pt-1.5 text-xs font-bold text-ink">
                  Total commande : {formatFCFA(result.totalPrice)}
                </div>
              ) : null}
            </div>
          ) : null}
          {result.valid ? (
            <Button className="mt-3.5" disabled={loading} onClick={() => handleCheckIn(result.code)}>
              {result.orderLines?.length ? 'Valider l’arrivée et lancer la commande' : 'Valider le check-in'}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
