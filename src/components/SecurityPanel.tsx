import { CheckCircle2, Download, KeyRound, Lock, LogOut, Mail, ShieldCheck, XCircle } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState, type ReactNode } from 'react';
import {
  disableTotpApi,
  enableTotpApi,
  exportAccountApi,
  isApiErrorKind,
  logoutAllApi,
  sendEmailOtpApi,
  setupTotpApi,
  verifyEmailOtpApi,
} from '../api/client';
import { fetchMe } from '../api/spaces';
import type { AccountExport } from '../shared/apiContract';
import { useAsyncAction } from '../hooks/useAppData';
import type { AuthUser } from '../types';
import { Alert, Badge, Button, ConfirmModal, Input } from './ui';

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

/** Browser download of the account export (data-subject access right). */
function downloadExport(data: AccountExport) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `staydine-mes-donnees-${data.exported_at.slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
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
  const [password, setPassword] = useState('');
  const [devOtp, setDevOtp] = useState(initialDevOtp);
  const [info, setInfo] = useState('');
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauth: string } | null>(null);
  const [totpQrUrl, setTotpQrUrl] = useState('');
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  useEffect(() => {
    if (!totpSetup?.otpauth) return;
    QRCode.toDataURL(totpSetup.otpauth, { width: 190, margin: 2 }).then(setTotpQrUrl);
  }, [totpSetup]);

  /** 409 = 2FA already enabled (e.g. from the mobile app): resync the profile instead of failing. */
  const startTotpSetup = () =>
    run(async () => {
      try {
        setTotpSetup(await setupTotpApi());
      } catch (err) {
        if (!isApiErrorKind(err, 'conflict')) throw err;
        onUserUpdate((await fetchMe()).user);
        setInfo('La double authentification est déjà active sur ce compte.');
      }
    }, 'Impossible d’initialiser la 2FA.');

  const logoutEverywhere = () => {
    setConfirmLogoutAll(false);
    run(async () => {
      await logoutAllApi();
      // The token is now revoked: the next authenticated call answers 401 and the shared
      // unauthorized handler (useSession) clears the local session and redirects.
      await fetchMe().catch(() => undefined);
    }, 'Impossible de fermer les sessions.');
  };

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
            onClick={startTotpSetup}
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
          <div className="flex flex-col gap-2">
            <p className="text-xs text-ink-secondary">
              Pour désactiver la 2FA, saisissez votre code actuel et votre mot de passe. Vos autres sessions seront fermées.
            </p>
            <div className="flex gap-2">
              <CodeInput value={code} onChange={setCode} placeholder="Code TOTP actuel" />
              <Input
                type="password"
                autoComplete="current-password"
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button
              variant="danger"
              disabled={loading || !password}
              onClick={() =>
                updateWith(
                  async (c) => {
                    const updated = await disableTotpApi(c, password);
                    setPassword('');
                    return updated;
                  },
                  'Double authentification 2FA désactivée. Vos autres sessions ont été fermées.',
                  'Code TOTP ou mot de passe invalide.'
                )
              }
            >
              Désactiver
            </Button>
          </div>
        ) : null}
      </SecurityBox>

      <SecurityBox
        icon={<KeyRound size={17} />}
        title="Sessions & données personnelles"
        status={{ ok: true, label: 'Vos droits' }}
      >
        <p className="mb-2.5 text-xs text-ink-secondary">
          Appareil perdu ? Fermez toutes les sessions. Vous pouvez aussi récupérer toutes vos données.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="linen"
            disabled={loading}
            onClick={() =>
              run(async () => {
                downloadExport(await exportAccountApi());
                setInfo('Export téléchargé.');
              }, 'Impossible d’exporter vos données.')
            }
          >
            <Download size={15} /> Exporter mes données (JSON)
          </Button>
          <Button variant="danger" disabled={loading} onClick={() => setConfirmLogoutAll(true)}>
            <LogOut size={15} /> Fermer toutes les sessions
          </Button>
        </div>
      </SecurityBox>

      {confirmLogoutAll ? (
        <ConfirmModal
          title="Fermer toutes les sessions"
          message="Vous serez déconnecté de tous vos appareils, y compris celui-ci."
          confirmLabel="Fermer toutes les sessions"
          busy={loading}
          onConfirm={logoutEverywhere}
          onCancel={() => setConfirmLogoutAll(false)}
        />
      ) : null}
    </div>
  );
}
