import { CheckCircle2, Lock, Mail, ShieldCheck, XCircle } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState, type ReactNode } from 'react';
import { disableTotpApi, enableTotpApi, sendEmailOtpApi, setupTotpApi, verifyEmailOtpApi } from '../api/client';
import { useAsyncAction } from '../hooks/useAppData';
import type { AuthUser } from '../types';
import { Alert, Badge, Button, Input } from './ui';

function SecurityBox({
  icon,
  title,
  status,
  children,
}: {
  icon: ReactNode;
  title: string;
  status: { ok: boolean; label: string };
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-line p-4">
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-[15px] font-bold">
          {icon} {title}
        </div>
        <Badge tone={status.ok ? 'ok' : 'outline'}>{status.label}</Badge>
      </div>
      {children}
    </div>
  );
}

function CodeInput(props: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <Input
      placeholder={props.placeholder ?? 'Code 6 chiffres'}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      maxLength={6}
      inputMode="numeric"
    />
  );
}

/** Logged-in account security: email OTP verification and TOTP 2FA. */
export function SecurityPanel({
  user,
  initialDevOtp,
  onUserUpdate,
}: {
  user: AuthUser;
  initialDevOtp?: string;
  onUserUpdate: (user: AuthUser) => void;
}) {
  const { loading, error, run } = useAsyncAction();
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState(initialDevOtp);
  const [info, setInfo] = useState('');
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauth: string } | null>(null);
  const [totpQrUrl, setTotpQrUrl] = useState('');

  useEffect(() => {
    if (!totpSetup?.otpauth) return;
    QRCode.toDataURL(totpSetup.otpauth, { width: 190, margin: 2 }).then(setTotpQrUrl);
  }, [totpSetup]);

  const updateWith = (call: (c: string) => Promise<AuthUser>, message: string, fallback: string) =>
    run(async () => {
      onUserUpdate(await call(code.trim()));
      setCode('');
      setInfo(message);
    }, fallback);

  return (
    <div className="flex flex-col gap-[18px]">
      {error ? (
        <Alert tone="danger">
          <XCircle size={15} className="shrink-0" /> {error}
        </Alert>
      ) : null}
      {info ? (
        <Alert>
          <CheckCircle2 size={15} className="shrink-0" /> {info}
        </Alert>
      ) : null}

      <SecurityBox
        icon={<Mail size={17} />}
        title="Vérification Email (OTP)"
        status={{ ok: Boolean(user.email_verified_at), label: user.email_verified_at ? 'Vérifié' : 'En attente' }}
      >
        {!user.email_verified_at ? (
          <form
            className="flex flex-col gap-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              updateWith(verifyEmailOtpApi, 'Adresse email vérifiée avec succès.', 'Code OTP invalide.');
            }}
          >
            {devOtp ? <Badge>Code de test (dev) : {devOtp}</Badge> : null}
            <div className="flex gap-2">
              <CodeInput value={code} onChange={setCode} />
              <Button type="submit" variant="secondary" disabled={loading}>
                Valider
              </Button>
            </div>
            <Button
              variant="linen"
              disabled={loading}
              onClick={() =>
                run(async () => {
                  const res = await sendEmailOtpApi();
                  setDevOtp(res.dev_otp);
                  setInfo(res.message);
                }, 'Envoi impossible.')
              }
            >
              Envoyer un nouveau code OTP
            </Button>
          </form>
        ) : null}
      </SecurityBox>

      <SecurityBox
        icon={<ShieldCheck size={17} />}
        title="Double authentification (TOTP)"
        status={{ ok: Boolean(user.totp_enabled), label: user.totp_enabled ? 'Activée' : 'Inactive' }}
      >
        {!user.totp_enabled && !totpSetup ? (
          <Button
            variant="secondary"
            block
            disabled={loading}
            onClick={() => run(async () => setTotpSetup(await setupTotpApi()), 'Impossible d’initialiser la 2FA.')}
          >
            <Lock size={15} /> Configurer la 2FA (QR Code)
          </Button>
        ) : null}

        {!user.totp_enabled && totpSetup ? (
          <div className="flex flex-col items-center gap-2.5">
            <p className="text-center text-xs text-ink-secondary">
              Scannez ce QR code avec Google Authenticator ou Authy :
            </p>
            {totpQrUrl ? <img src={totpQrUrl} alt="TOTP QR" width={180} height={180} /> : null}
            <code className="rounded-md bg-linen px-2.5 py-1.5 text-xs">{totpSetup.secret}</code>
            <div className="flex w-full gap-2">
              <CodeInput value={code} onChange={setCode} />
              <Button
                disabled={loading}
                onClick={() =>
                  run(async () => {
                    onUserUpdate(await enableTotpApi(code.trim()));
                    setTotpSetup(null);
                    setCode('');
                    setInfo('Double authentification 2FA activée.');
                  }, 'Code TOTP invalide.')
                }
              >
                Activer
              </Button>
            </div>
          </div>
        ) : null}

        {user.totp_enabled ? (
          <div className="flex gap-2">
            <CodeInput value={code} onChange={setCode} placeholder="Code TOTP actuel" />
            <Button
              variant="danger"
              disabled={loading}
              onClick={() => updateWith(disableTotpApi, 'Double authentification 2FA désactivée.', 'Code TOTP invalide.')}
            >
              Désactiver
            </Button>
          </div>
        ) : null}
      </SecurityBox>
    </div>
  );
}
