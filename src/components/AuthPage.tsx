import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import {
  disableTotpApi,
  enableTotpApi,
  loginApi,
  registerApi,
  sendEmailOtpApi,
  setAuthToken,
  setupTotpApi,
  verifyEmailOtpApi,
} from '../api/client';
import { useAsyncAction } from '../hooks/useAppData';
import { readStorage, writeStorage } from '../lib/utils';
import type { AuthUser } from '../types';
import { Alert, Badge, Button, Input, Stepper } from './ui';

export type ActorRole = 'client' | 'hotel' | 'restaurant';

interface Props {
  initialMode?: 'login' | 'register';
  initialRole?: ActorRole;
  user: AuthUser | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onUserUpdate: (user: AuthUser) => void;
  onBack: () => void;
  onNavigateAuth: (mode: 'login' | 'register', role?: ActorRole) => void;
}

const GOOGLE_OAUTH_URL =
  (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/api\/?$/, '') + '/oauth2';

const ACTOR_META: Record<
  ActorRole,
  {
    label: string;
    image: string;
    headlinePrefix: string;
    headlineAccent: string;
    subtitle: string;
    badge: string;
    formTitle: string;
    formSub: string;
    cta: string;
    steps: string[];
  }
> = {
  client: {
    label: 'Client',
    image: '/images/auth-hospitality.jpg',
    headlinePrefix: 'Simplifiez vos séjours et',
    headlineAccent: 'vos tables.',
    subtitle:
      'Réservez les meilleurs hôtels et restaurants du Sénégal avec Pass QR instantané et -15 % membre.',
    badge: 'Dakar, Almadies, Ngor, Saly',
    formTitle: 'Créer un compte',
    formSub: 'Profitez de -15 % membre et de vos Pass QR hors-ligne',
    cta: 'Créer mon compte',
    steps: ['Identité', 'Sécurité', 'Vérification'],
  },
  hotel: {
    label: 'Hôtelier',
    image: '/images/hero-hotel.jpg',
    headlinePrefix: 'Pilotez vos chambres et',
    headlineAccent: 'vos arrivées.',
    subtitle:
      'Recevez des réservations directes, encaissez par Wave ou Orange Money et validez vos check-ins en 2 secondes.',
    badge: 'Espace Hôtelier, Mise en ligne en 48 h',
    formTitle: 'Inscrire votre hôtel',
    formSub: 'Créez votre compte établissement en 3 étapes rapides',
    cta: 'Créer mon compte hôtelier',
    steps: ['Établissement', 'Responsable', 'Sécurité'],
  },
  restaurant: {
    label: 'Restaurateur',
    image: '/images/restaut2.jpg',
    headlinePrefix: 'Remplissez vos tables et',
    headlineAccent: 'vos services.',
    subtitle:
      'Activez la réservation par créneau et la pré-commande des plats pour réduire les no-shows et fluidifier votre salle.',
    badge: 'Espace Restaurateur, Pré-commande & Pass QR',
    formTitle: 'Inscrire votre restaurant',
    formSub: 'Créez votre compte restaurateur en 3 étapes rapides',
    cta: 'Créer mon compte restaurateur',
    steps: ['Établissement', 'Responsable', 'Sécurité'],
  },
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.44c-.28 1.48-1.12 2.74-2.39 3.58v2.98h3.87c2.26-2.08 3.57-5.15 3.57-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-2.98c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.08C3.25 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.31A7.21 7.21 0 0 1 4.9 12c0-.8.14-1.58.38-2.31V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.08z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.7 1.28 6.61l4 3.08c.95-2.84 3.6-4.94 6.72-4.94z"
      />
    </svg>
  );
}

const inputCls =
  'h-12 w-full rounded-xl border border-transparent bg-linen px-4 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-espresso focus:bg-surface';

export function AuthPage({
  initialMode = 'login',
  initialRole = 'client',
  user,
  onAuthSuccess,
  onUserUpdate,
  onBack,
  onNavigateAuth,
}: Props) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const role = initialRole;
  const [step, setStep] = useState<'form' | 'totp' | 'otp'>('form');
  const [regStep, setRegStep] = useState(0);

  // Common fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Partner-specific fields
  const [venueName, setVenueName] = useState('');
  const [city, setCity] = useState('Dakar, Almadies');
  const [phone, setPhone] = useState('');
  const [extraDetail, setExtraDetail] = useState('');

  // OTP / TOTP state
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState<string | undefined>();
  const [info, setInfo] = useState('');
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauth: string } | null>(null);
  const [totpQrUrl, setTotpQrUrl] = useState('');
  const { loading, error, setError, run } = useAsyncAction();

  useEffect(() => {
    if (!totpSetup?.otpauth) return;
    QRCode.toDataURL(totpSetup.otpauth, { width: 184, margin: 2 }).then(setTotpQrUrl);
  }, [totpSetup]);

  const activeMeta = mode === 'login' ? ACTOR_META.client : ACTOR_META[role];
  const lastFormStep = role === 'client' ? 1 : 2;

  const handleNextStep = () => {
    setError('');
    if (role === 'client') {
      if (regStep === 0) {
        if (name.trim().length < 2) return setError('Veuillez saisir votre nom complet.');
        if (!email.includes('@')) return setError('Veuillez saisir une adresse email valide.');
        setRegStep(1);
      }
    } else {
      if (regStep === 0) {
        if (venueName.trim().length < 2) return setError('Veuillez saisir le nom de votre établissement.');
        if (!extraDetail.trim()) {
          return setError(
            role === 'hotel'
              ? 'Indiquez le nombre de chambres.'
              : 'Indiquez votre type de cuisine.'
          );
        }
        setRegStep(1);
      } else if (regStep === 1) {
        if (name.trim().length < 2) return setError('Veuillez saisir le nom du responsable.');
        if (phone.trim().length < 6) return setError('Veuillez saisir un numéro de téléphone valide.');
        if (!email.includes('@')) return setError('Veuillez saisir un email professionnel valide.');
        setRegStep(2);
      }
    }
  };

  const handleCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setInfo('');

    if (mode === 'register' && regStep < lastFormStep) {
      handleNextStep();
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

    run(async () => {
      if (mode === 'login') {
        const res = await loginApi(email.trim(), password);
        if (res.status === 202 || res.data.requires_totp) {
          setStep('totp');
          return;
        }
        if (res.data.token && res.data.user) {
          setAuthToken(res.data.token);
          onAuthSuccess(res.data.token, res.data.user);
          onBack();
        }
      } else {
        if (role !== 'client' && venueName.trim()) {
          const prev = readStorage<Record<string, unknown>[]>('staydine_web_partner_leads', []);
          writeStorage('staydine_web_partner_leads', [
            {
              id: `pro-${Date.now()}`,
              type: role,
              name: venueName.trim(),
              ownerName: name.trim(),
              city: city.trim(),
              phone: phone.trim(),
              detail: extraDetail.trim(),
              contact: email.trim(),
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ]);
        }

        const displayName =
          role === 'client' ? name.trim() : `${name.trim()} (${venueName.trim()})`;
        const data = await registerApi(displayName, email.trim(), password);
        setAuthToken(data.token);
        onAuthSuccess(data.token, data.user);
        setDevOtp(data.dev_otp);
        if (data.requires_email_verification) setStep('otp');
        else onBack();
      }
    }, 'Erreur d’authentification.');
  };

  const handleTotpLogin = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const res = await loginApi(email.trim(), password, code.trim());
      if (res.data.token && res.data.user) {
        setAuthToken(res.data.token);
        onAuthSuccess(res.data.token, res.data.user);
        onBack();
      }
    }, 'Code TOTP invalide.');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const updated = await verifyEmailOtpApi(code.trim());
      onUserUpdate(updated);
      setInfo('Adresse email vérifiée avec succès.');
      setCode('');
      if (step === 'otp') onBack();
    }, 'Code OTP invalide.');
  };

  const handleSendOtp = () =>
    run(async () => {
      const res = await sendEmailOtpApi();
      setDevOtp(res.dev_otp);
      setInfo(res.message);
    }, 'Envoi impossible.');

  const handleStartTotp = () =>
    run(async () => setTotpSetup(await setupTotpApi()), 'Impossible d’initialiser la 2FA.');

  const handleEnableTotp = () =>
    run(async () => {
      onUserUpdate(await enableTotpApi(code.trim()));
      setTotpSetup(null);
      setCode('');
      setInfo('Double authentification 2FA activée.');
    }, 'Code TOTP invalide.');

  const handleDisableTotp = () =>
    run(async () => {
      onUserUpdate(await disableTotpApi(code.trim()));
      setCode('');
      setInfo('Double authentification 2FA désactivée.');
    }, 'Code TOTP invalide.');

  const toggleMode = () => {
    const next = mode === 'login' ? 'register' : 'login';
    setMode(next);
    setRegStep(0);
    setError('');
    setInfo('');
    onNavigateAuth(next, next === 'register' ? role : undefined);
  };

  const showStepper = mode === 'register' && (!user || step === 'otp');
  const currentStepperIndex = step === 'otp' ? activeMeta.steps.length - 1 : regStep;

  return (
    <div className="min-h-screen bg-surface p-4 sm:p-6 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1160px] grid-cols-1 items-stretch gap-8 lg:grid-cols-2">
        {/* LEFT EDITORIAL VISUAL CARD */}
        <div className="relative hidden flex-col justify-between overflow-hidden rounded-[28px] bg-espresso text-white lg:flex">
          <img
            src={activeMeta.image}
            alt={activeMeta.label}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-espresso/92 via-espresso/58 to-espresso/25" />

          <div className="relative z-10 px-10 pt-12">
            <h2 className="max-w-[390px] text-[38px] leading-[1.12] font-extrabold tracking-[-0.03em]">
              {activeMeta.headlinePrefix}{' '}
              <span className="relative inline-block">
                {activeMeta.headlineAccent}
                <svg
                  viewBox="0 0 210 14"
                  fill="none"
                  className="absolute -bottom-2 left-0 w-full"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10.5C58 2.5 148 2 207 9.5"
                    stroke="#F4F1EE"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>
            <p className="mt-5 max-w-[370px] text-[15px] leading-relaxed text-white/85">
              {activeMeta.subtitle}
            </p>
          </div>

          <div className="relative z-10 px-10 pb-8">
            <div className="inline-flex items-center gap-2 rounded-lg bg-espresso/75 px-3.5 py-2 text-xs font-semibold text-linen backdrop-blur-xs">
              <CheckCircle2 size={14} /> {activeMeta.badge}
            </div>
          </div>
        </div>

        {/* RIGHT AUTH FORM COLUMN */}
        <div className="flex flex-col justify-between py-2 sm:px-6 lg:px-10">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-semibold text-ink-secondary transition-colors hover:bg-linen hover:text-ink"
            >
              <ArrowLeft size={15} /> Retour à Staydine
            </button>
          </div>

          <div className="mx-auto my-6 w-full max-w-[420px]">
            {/* Centered Brand Mark */}
            <div className="mb-5 flex items-center justify-center gap-2.5">
              <span className="grid size-10 place-items-center rounded-full bg-espresso text-sm font-extrabold text-white">
                SD
              </span>
              <span className="text-[22px] font-extrabold tracking-[-0.025em] text-ink">Staydine</span>
            </div>

            {/* Centered Heading */}
            <div className="mb-6 text-center">
              <h1 className="text-[26px] font-extrabold tracking-[-0.025em] text-ink">
                {user && step === 'form'
                  ? 'Sécurité du compte'
                  : step === 'totp'
                    ? 'Vérification 2FA'
                    : step === 'otp'
                      ? 'Vérifiez votre email'
                      : mode === 'login'
                        ? 'Bon retour'
                        : activeMeta.formTitle}
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                {user && step === 'form'
                  ? user.email
                  : step === 'totp'
                    ? 'Saisissez le code à 6 chiffres de votre application Authenticator'
                    : step === 'otp'
                      ? 'Entrez le code de confirmation envoyé à votre adresse email'
                      : mode === 'login'
                        ? 'Connectez-vous à votre espace Staydine'
                        : activeMeta.formSub}
              </p>
            </div>

            {/* Clean Guided Stepper for Signup */}
            {showStepper ? <Stepper steps={activeMeta.steps} current={currentStepperIndex} /> : null}

            {error ? (
              <Alert tone="danger" className="mb-4">
                {error}
              </Alert>
            ) : null}

            {info ? (
              <Alert className="mb-4">
                <CheckCircle2 size={15} className="shrink-0" /> {info}
              </Alert>
            ) : null}

            {/* Logged-in Account Security Panel */}
            {user && step === 'form' ? (
              <div className="flex flex-col gap-4">
                <div className="rounded-xl border border-line bg-surface p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <Mail size={16} /> Vérification Email (OTP)
                    </span>
                    <Badge tone={user.email_verified_at ? 'ok' : 'subtle'}>
                      {user.email_verified_at ? 'Vérifié' : 'En attente'}
                    </Badge>
                  </div>
                  {!user.email_verified_at ? (
                    <form onSubmit={handleVerifyOtp} className="flex flex-col gap-2.5">
                      {devOtp ? <Badge tone="ok">Code de test (dev) : {devOtp}</Badge> : null}
                      <div className="flex gap-2">
                        <Input
                          placeholder="Code 6 chiffres"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          maxLength={6}
                        />
                        <Button type="submit" disabled={loading}>
                          Valider
                        </Button>
                      </div>
                      <Button type="button" variant="linen" onClick={handleSendOtp} disabled={loading}>
                        Envoyer un nouveau code OTP
                      </Button>
                    </form>
                  ) : null}
                </div>

                <div className="rounded-xl border border-line bg-surface p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold">
                      <ShieldCheck size={16} /> Double authentification (2FA)
                    </span>
                    <Badge tone={user.totp_enabled ? 'ok' : 'subtle'}>
                      {user.totp_enabled ? 'Activée' : 'Inactive'}
                    </Badge>
                  </div>

                  {!user.totp_enabled && !totpSetup ? (
                    <Button block onClick={handleStartTotp} disabled={loading}>
                      <Lock size={15} /> Configurer la 2FA (QR Code)
                    </Button>
                  ) : null}

                  {!user.totp_enabled && totpSetup ? (
                    <div className="flex flex-col items-center gap-2.5">
                      <p className="text-center text-xs text-ink-secondary">
                        Scannez ce QR code avec Google Authenticator ou Authy :
                      </p>
                      {totpQrUrl ? <img src={totpQrUrl} alt="TOTP QR" width={170} height={170} /> : null}
                      <code className="rounded-md bg-linen px-2.5 py-1.5 text-xs">{totpSetup.secret}</code>
                      <div className="flex w-full gap-2">
                        <Input
                          placeholder="Code 6 chiffres"
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          maxLength={6}
                        />
                        <Button onClick={handleEnableTotp} disabled={loading}>
                          Activer
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {user.totp_enabled ? (
                    <div className="flex gap-2">
                      <Input
                        placeholder="Code TOTP actuel"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        maxLength={6}
                      />
                      <Button variant="danger" onClick={handleDisableTotp} disabled={loading}>
                        Désactiver
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : step === 'totp' ? (
              <form onSubmit={handleTotpLogin} className="flex flex-col gap-4">
                <input
                  className="h-12 w-full rounded-xl border border-transparent bg-linen px-4 text-center text-base font-semibold tracking-[0.25em] text-ink outline-none focus:border-espresso focus:bg-surface"
                  placeholder="000 000"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={6}
                  required
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="h-12 w-full rounded-xl bg-espresso text-sm font-bold text-white transition-colors hover:bg-espresso-hover disabled:opacity-55"
                >
                  {loading ? 'Vérification...' : 'Valider la connexion 2FA'}
                </button>
              </form>
            ) : step === 'otp' ? (
              <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
                {devOtp ? (
                  <div className="flex justify-center">
                    <Badge tone="ok">Code de test (dev) : {devOtp}</Badge>
                  </div>
                ) : null}
                <input
                  className="h-12 w-full rounded-xl border border-transparent bg-linen px-4 text-center text-base font-semibold tracking-[0.25em] text-ink outline-none focus:border-espresso focus:bg-surface"
                  placeholder="000 000"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={6}
                  required
                />
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={onBack}
                    className="h-12 flex-1 rounded-xl bg-linen text-sm font-semibold text-ink hover:bg-linen-hover"
                  >
                    Plus tard
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="h-12 flex-1 rounded-xl bg-espresso text-sm font-bold text-white hover:bg-espresso-hover disabled:opacity-55"
                  >
                    Vérifier
                  </button>
                </div>
              </form>
            ) : mode === 'login' ? (
              /* Login Form */
              <form onSubmit={handleCredentials} className="flex flex-col gap-3.5">
                <input
                  type="email"
                  className={inputCls}
                  placeholder="Adresse email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className={`${inputCls} pr-11`}
                    placeholder="Mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setInfo(
                        'Contactez support@staydine.sn ou utilisez votre compte Google pour récupérer votre accès.'
                      )
                    }
                    className="text-xs font-medium text-ink-secondary hover:text-ink"
                  >
                    Mot de passe oublié ?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 h-12 w-full rounded-xl bg-espresso text-sm font-bold text-white transition-colors hover:bg-espresso-hover disabled:opacity-55"
                >
                  {loading ? 'Chargement...' : 'Se connecter'}
                </button>

                <div className="my-1.5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-line" />
                  <span className="text-xs text-ink-muted">Ou continuer avec</span>
                  <span className="h-px flex-1 bg-line" />
                </div>
                <a
                  href={GOOGLE_OAUTH_URL}
                  className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-canvas"
                >
                  <GoogleIcon /> Continuer avec Google
                </a>

                <p className="mt-3 text-center text-xs text-ink-secondary">
                  Pas encore de compte ?{' '}
                  <button
                    type="button"
                    onClick={toggleMode}
                    className="font-bold text-espresso underline underline-offset-2 hover:text-espresso-hover"
                  >
                    S’inscrire
                  </button>
                </p>
              </form>
            ) : (
              /* Guided Step-by-Step Register Form (Client / Hôtelier / Restaurateur) */
              <form onSubmit={handleCredentials} className="flex flex-col gap-3.5">
                {role === 'client' && regStep === 0 ? (
                  <>
                    <input
                      className={inputCls}
                      placeholder="Nom complet"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                    <input
                      type="email"
                      className={inputCls}
                      placeholder="Adresse email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </>
                ) : null}

                {role !== 'client' && regStep === 0 ? (
                  <>
                    <input
                      className={inputCls}
                      placeholder={
                        role === 'hotel' ? 'Nom de l’hôtel (ex. Hôtel Terrou-Bi)' : 'Nom du restaurant (ex. Le Lagon)'
                      }
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      required
                    />
                    <select className={inputCls} value={city} onChange={(e) => setCity(e.target.value)}>
                      <option value="Dakar, Almadies">Dakar, Almadies</option>
                      <option value="Dakar, Corniche Ouest">Dakar, Corniche Ouest</option>
                      <option value="Dakar, Plateau">Dakar, Plateau</option>
                      <option value="Dakar, Ngor">Dakar, Ngor</option>
                      <option value="Saly">Saly</option>
                      <option value="Saint-Louis">Saint-Louis</option>
                    </select>
                    <input
                      className={inputCls}
                      placeholder={role === 'hotel' ? 'Nombre de chambres' : 'Type de cuisine (ex. Gastronomie, Poissons)'}
                      value={extraDetail}
                      onChange={(e) => setExtraDetail(e.target.value)}
                      required
                    />
                  </>
                ) : null}

                {role !== 'client' && regStep === 1 ? (
                  <>
                    <input
                      className={inputCls}
                      placeholder="Nom du responsable"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                    <input
                      type="tel"
                      className={inputCls}
                      placeholder="Téléphone professionnel (+221 77 ...)"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                    <input
                      type="email"
                      className={inputCls}
                      placeholder="Email professionnel"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </>
                ) : null}

                {regStep === lastFormStep ? (
                  <>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        className={`${inputCls} pr-11`}
                        placeholder="Créer un mot de passe (6 car. min)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                        className="absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-muted hover:text-ink"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={inputCls}
                      placeholder="Confirmer le mot de passe"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={6}
                      required
                    />
                  </>
                ) : null}

                <div className="mt-1 flex gap-2.5">
                  {regStep > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setRegStep((s) => Math.max(0, s - 1));
                      }}
                      className="h-12 flex-1 rounded-xl bg-linen text-sm font-semibold text-ink hover:bg-linen-hover"
                    >
                      Précédent
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex h-12 flex-[1.5] items-center justify-center gap-2 rounded-xl bg-espresso text-sm font-bold text-white transition-colors hover:bg-espresso-hover disabled:opacity-55"
                  >
                    {regStep < lastFormStep ? (
                      <>
                        Continuer <ArrowRight size={15} />
                      </>
                    ) : loading ? (
                      'Création...'
                    ) : (
                      activeMeta.cta
                    )}
                  </button>
                </div>

                {role === 'client' && regStep === 0 ? (
                  <>
                    <div className="my-1.5 flex items-center gap-3">
                      <span className="h-px flex-1 bg-line" />
                      <span className="text-xs text-ink-muted">Ou continuer avec</span>
                      <span className="h-px flex-1 bg-line" />
                    </div>
                    <a
                      href={GOOGLE_OAUTH_URL}
                      className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-canvas"
                    >
                      <GoogleIcon /> Continuer avec Google
                    </a>
                  </>
                ) : null}

                <p className="mt-3 text-center text-xs text-ink-secondary">
                  Vous avez déjà un compte ?{' '}
                  <button
                    type="button"
                    onClick={toggleMode}
                    className="font-bold text-espresso underline underline-offset-2 hover:text-espresso-hover"
                  >
                    Se connecter
                  </button>
                </p>
              </form>
            )}
          </div>

          <div className="text-center text-xs text-ink-muted">
            © {new Date().getFullYear()} Staydine, Hôtels & Restaurants au Sénégal
          </div>
        </div>
      </div>
    </div>
  );
}
