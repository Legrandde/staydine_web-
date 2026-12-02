import { ArrowLeft, ArrowRight, BedDouble, CheckCircle2, Mail, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { cx, readStorage, writeStorage } from '../lib/utils';
import { Alert, Button, StaydineLogo, Stepper } from './ui';

interface EstablishmentSubmission {
  id: string;
  type: 'hotel' | 'restaurant';
  name: string;
  city: string;
  address: string;
  phone: string;
  email: string;
  capacityOrCuisine: string;
  startingPrice: string;
  virtualTourUrl?: string;
  description: string;
  createdAt: string;
}

const LEADS_KEY = 'staydine_web_partner_leads';
const STEPS = ['Catégorie', 'Identité', 'Lieu & Tarifs', 'Contact'];

const inputCls =
  'h-12 w-full rounded-xl border border-transparent bg-linen px-4 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-espresso focus:bg-surface';

export function AddEstablishmentPage({
  onBack,
  onCreateAccount,
}: {
  onBack: () => void;
  onCreateAccount: (type: 'hotel' | 'restaurant') => void;
}) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [type, setType] = useState<'hotel' | 'restaurant'>('hotel');
  const [name, setName] = useState('');
  const [city, setCity] = useState('Dakar, Almadies');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [capacityOrCuisine, setCapacityOrCuisine] = useState('');
  const [startingPrice, setStartingPrice] = useState('');
  const [virtualTourUrl, setVirtualTourUrl] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState<EstablishmentSubmission | null>(null);

  const isHotel = type === 'hotel';

  const handleNext = () => {
    setError('');
    if (step === 0) {
      setStep(1);
    } else if (step === 1) {
      if (name.trim().length < 2) return setError('Veuillez saisir le nom de votre établissement.');
      if (!capacityOrCuisine.trim()) {
        return setError(isHotel ? 'Indiquez le nombre de chambres.' : 'Indiquez votre type de cuisine.');
      }
      setStep(2);
    } else if (step === 2) {
      if (address.trim().length < 3) return setError('Veuillez indiquer votre adresse.');
      if (!startingPrice.trim()) return setError('Veuillez indiquer un tarif indicatif en FCFA.');
      setStep(3);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }
    setError('');
    if (phone.trim().length < 6) return setError('Veuillez saisir un numéro de téléphone valide.');
    if (!email.includes('@')) return setError('Veuillez saisir un email professionnel valide.');

    const entry: EstablishmentSubmission = {
      id: `est-${Date.now()}`,
      type,
      name: name.trim(),
      city,
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      capacityOrCuisine: capacityOrCuisine.trim(),
      startingPrice: startingPrice.trim(),
      virtualTourUrl: virtualTourUrl.trim() || undefined,
      description: description.trim(),
      createdAt: new Date().toISOString(),
    };
    const prev = readStorage<EstablishmentSubmission[]>(LEADS_KEY, []);
    writeStorage(LEADS_KEY, [entry, ...prev]);
    setSubmitted(entry);
  };

  const mailtoHref = submitted
    ? `mailto:partenaires@staydine.sn?subject=${encodeURIComponent(
        `Ajout ${submitted.type === 'hotel' ? 'Hôtel' : 'Restaurant'} - ${submitted.name}`
      )}&body=${encodeURIComponent(
        [
          `Bonjour l'équipe Staydine,`,
          ``,
          `Établissement : ${submitted.name}`,
          `Catégorie : ${submitted.type === 'hotel' ? 'Hôtel' : 'Restaurant'}`,
          `Zone : ${submitted.city}`,
          `Adresse : ${submitted.address}`,
          `${submitted.type === 'hotel' ? 'Chambres' : 'Cuisine'} : ${submitted.capacityOrCuisine}`,
          `Tarif indicatif : ${submitted.startingPrice} FCFA`,
          `Téléphone : ${submitted.phone}`,
          `Email : ${submitted.email}`,
          `Description : ${submitted.description}`,
        ].join('\n')
      )}`
    : '';

  return (
    <div className="min-h-screen bg-surface p-4 sm:p-6 lg:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-[1160px] grid-cols-1 items-stretch gap-8 lg:grid-cols-2">
        {/* Left Visual Card */}
        <div className="relative hidden flex-col justify-between overflow-hidden rounded-[28px] bg-espresso text-white lg:flex">
          <img
            src={isHotel ? '/images/hero-hotel.jpg' : '/images/restaut2.jpg'}
            alt={isHotel ? 'Hôtel partenaire Staydine' : 'Restaurant partenaire Staydine'}
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-espresso/92 via-espresso/58 to-espresso/25" />

          <div className="relative z-10 px-10 pt-12">
            <h2 className="max-w-[390px] text-[38px] leading-[1.12] font-extrabold tracking-[-0.03em]">
              {isHotel ? 'Référencez votre hôtel et' : 'Référencez votre table et'}{' '}
              <span className="relative inline-block">
                {isHotel ? 'vos chambres.' : 'votre carte.'}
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
              {isHotel
                ? 'Mise en ligne accompagnée en moins de 48 h, paiements Wave & Orange Money et check-in par Pass QR.'
                : 'Attirez de nouveaux clients, activez la pré-commande de vos plats et contrôlez les arrivées en 2 secondes.'}
            </p>
          </div>
        </div>

        {/* Right Upwork-Style Guided Stepper Column */}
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

          <div className="mx-auto my-6 w-full max-w-[460px]">
            <div className="mb-5 flex items-center justify-center gap-2.5">
              <StaydineLogo size={38} />
              <span className="text-[22px] font-extrabold tracking-[-0.025em] text-ink">Staydine</span>
            </div>

            <div className="mb-6 text-center">
              <h1 className="text-[26px] font-extrabold tracking-[-0.025em] text-ink">
                {step === 0 && !submitted
                  ? 'Quel établissement souhaitez-vous ajouter ?'
                  : 'Ajouter votre établissement'}
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                {step === 0 && !submitted
                  ? 'Choisissez votre profil pour démarrer votre inscription'
                  : `Renseignez votre ${isHotel ? 'hôtel' : 'restaurant'} en quelques étapes`}
              </p>
            </div>

            {!submitted ? <Stepper steps={STEPS} current={step} /> : null}

            {error ? (
              <Alert tone="danger" className="mb-4">
                {error}
              </Alert>
            ) : null}

            {submitted ? (
              <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
                <Alert>
                  <CheckCircle2 size={16} className="shrink-0" />
                  <span>
                    Dossier enregistré pour <strong>{submitted.name}</strong> ({submitted.city}).
                  </span>
                </Alert>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  Vous pouvez transmettre immédiatement votre dossier par email ou créer dès maintenant
                  votre compte {submitted.type === 'hotel' ? 'hôtelier' : 'restaurateur'}.
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => onCreateAccount(submitted.type)}
                    className="h-11 w-full rounded-xl bg-espresso text-sm font-bold text-white hover:bg-espresso-hover"
                  >
                    Créer mon compte {submitted.type === 'hotel' ? 'hôtelier' : 'restaurateur'}
                  </button>
                  <a
                    href={mailtoHref}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-semibold text-ink hover:bg-canvas"
                  >
                    <Mail size={15} /> Envoyer le dossier par email
                  </a>
                  <Button
                    variant="linen"
                    onClick={() => {
                      setSubmitted(null);
                      setStep(0);
                      setName('');
                      setAddress('');
                      setDescription('');
                    }}
                  >
                    Ajouter un autre établissement
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {/* Step 0: Upwork-style selectable radio cards */}
                {step === 0 ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup">
                    {(
                      [
                        {
                          id: 'hotel',
                          icon: <BedDouble size={22} />,
                          title: 'Je gère un hôtel',
                          desc: 'Chambres, tarifs membre -15 % et check-in QR',
                        },
                        {
                          id: 'restaurant',
                          icon: <UtensilsCrossed size={22} />,
                          title: 'Je gère un restaurant',
                          desc: 'Tables par créneau, carte et pré-commande',
                        },
                      ] as const
                    ).map((card) => {
                      const active = type === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setType(card.id)}
                          className={cx(
                            'flex flex-col items-start gap-3 rounded-2xl border-2 p-5 text-left transition-colors',
                            active
                              ? 'border-espresso bg-linen/70'
                              : 'border-line bg-surface hover:border-line-strong'
                          )}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="grid size-10 place-items-center rounded-xl bg-surface text-espresso">
                              {card.icon}
                            </span>
                            <span
                              className={cx(
                                'grid size-5 place-items-center rounded-full border-2 transition-colors',
                                active ? 'border-espresso bg-espresso' : 'border-line-strong bg-surface'
                              )}
                            >
                              {active ? <span className="size-2 rounded-full bg-white" /> : null}
                            </span>
                          </div>
                          <div>
                            <div className="text-[15px] font-bold text-ink">{card.title}</div>
                            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{card.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {/* Step 1: Identity */}
                {step === 1 ? (
                  <>
                    <input
                      className={inputCls}
                      placeholder={isHotel ? 'Nom de l’hôtel' : 'Nom du restaurant'}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />

                    <select className={inputCls} value={city} onChange={(e) => setCity(e.target.value)}>
                      <option value="Dakar, Almadies">Dakar, Almadies</option>
                      <option value="Dakar, Corniche Ouest">Dakar, Corniche Ouest</option>
                      <option value="Dakar, Plateau">Dakar, Plateau</option>
                      <option value="Dakar, Ngor">Dakar, Ngor</option>
                      <option value="Saly, Petite Côte">Saly, Petite Côte</option>
                      <option value="Saint-Louis">Saint-Louis</option>
                    </select>

                    <input
                      className={inputCls}
                      placeholder={isHotel ? 'Nombre de chambres' : 'Type de cuisine (ex. Gastronomie, Poissons)'}
                      value={capacityOrCuisine}
                      onChange={(e) => setCapacityOrCuisine(e.target.value)}
                      required
                    />
                  </>
                ) : null}

                {/* Step 2: Location & Pricing */}
                {step === 2 ? (
                  <>
                    <input
                      className={inputCls}
                      placeholder="Adresse complète"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                    />
                    <input
                      type="number"
                      min={1000}
                      className={inputCls}
                      placeholder={isHotel ? 'Tarif moyen par nuit (FCFA)' : 'Ticket moyen par personne (FCFA)'}
                      value={startingPrice}
                      onChange={(e) => setStartingPrice(e.target.value)}
                      required
                    />
                    <input
                      type="url"
                      className={inputCls}
                      placeholder="Lien visite virtuelle 360° (Matterport, Kuula... optionnel)"
                      value={virtualTourUrl}
                      onChange={(e) => setVirtualTourUrl(e.target.value)}
                    />
                    <textarea
                      rows={3}
                      className="w-full rounded-xl border border-transparent bg-linen px-4 py-3 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-espresso focus:bg-surface"
                      placeholder={
                        isHotel
                          ? 'Décrivez brièvement vos chambres, vue mer, piscine...'
                          : 'Décrivez votre carte, spécialités, ambiance...'
                      }
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </>
                ) : null}

                {/* Step 3: Contact & Summary */}
                {step === 3 ? (
                  <>
                    <div className="rounded-xl bg-canvas p-3.5 text-xs text-ink-secondary">
                      <div className="font-bold text-ink">
                        {name}, {isHotel ? 'Hôtel' : 'Restaurant'}
                      </div>
                      <div className="mt-0.5">
                        {city}, {capacityOrCuisine}, {startingPrice} FCFA
                      </div>
                    </div>
                    <input
                      type="tel"
                      className={inputCls}
                      placeholder="Téléphone professionnel (+221 77...)"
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

                <div className="mt-1 flex gap-2.5">
                  {step > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setStep((s) => Math.max(0, s - 1));
                      }}
                      className="h-12 flex-1 rounded-xl bg-linen text-sm font-semibold text-ink hover:bg-linen-hover"
                    >
                      Précédent
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    className="inline-flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-espresso text-sm font-bold text-white transition-colors hover:bg-espresso-hover"
                  >
                    {step === 0 ? (
                      <>
                        Continuer comme {isHotel ? 'hôtelier' : 'restaurateur'} <ArrowRight size={15} />
                      </>
                    ) : step < 3 ? (
                      <>
                        Continuer <ArrowRight size={15} />
                      </>
                    ) : (
                      `Soumettre mon ${isHotel ? 'hôtel' : 'restaurant'}`
                    )}
                  </button>
                </div>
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
