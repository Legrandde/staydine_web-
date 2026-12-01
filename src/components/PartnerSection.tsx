import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Alert, Button, Chip, Field, Input } from './ui';

/** Genius-style member conversion block (visitors only). */
export function MemberBanner({ onOpenAuth }: { onOpenAuth: () => void }) {
  return (
    <section className="mt-11 flex flex-wrap items-center justify-between gap-6 rounded-xl border border-line bg-linen px-8 py-7">
      <div className="max-w-[620px]">
        <h2 className="text-[22px] font-extrabold">Connectez-vous, économisez 15 % dès aujourd’hui</h2>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Créez votre compte gratuit Staydine pour profiter des tarifs membre sur les hôtels, retrouver vos
          Pass QR et sécuriser votre compte par code 2FA.
        </p>
      </div>
      <div className="flex gap-2.5">
        <Button variant="secondary" onClick={onOpenAuth}>Se connecter</Button>
        <Button variant="white" onClick={onOpenAuth}>
          Créer un compte
        </Button>
      </div>
    </section>
  );
}

const PARTNER_BULLETS = [
  'Mise en ligne en moins de 48 heures',
  'Contrôle Pass QR inclus sur web et mobile',
  'Paiements Wave, Orange Money, carte ou sur place',
];

/** B2B lead capture for hotels and restaurants. */
export function PartnerSection({ onOpenProSpace }: { onOpenProSpace: () => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState<'hotel' | 'restaurant'>('hotel');
  const [contact, setContact] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <section
      id="partenaires"
      className="mt-11 grid grid-cols-1 items-center gap-8 rounded-2xl bg-espresso px-[34px] py-9 text-white lg:grid-cols-[1.05fr_0.95fr]"
    >
      <div>
        <h2 className="text-[26px] leading-[1.18] font-extrabold tracking-[-0.02em]">
          Ajoutez votre établissement sur Staydine
        </h2>
        <p className="mt-2.5 text-sm text-white/85">
          Augmentez vos réservations directes et validez les arrivées de vos clients en 2 secondes grâce au
          scanner QR Pro.
        </p>
        <ul className="mt-[18px] flex flex-col gap-2 text-sm text-white/95">
          {PARTNER_BULLETS.map((text) => (
            <li key={text} className="flex items-center gap-2">
              <CheckCircle2 size={16} /> {text}
            </li>
          ))}
        </ul>
        <Button variant="white" className="mt-5" onClick={onOpenProSpace}>
          Ouvrir l’Espace Pro QR <ArrowRight size={15} />
        </Button>
      </div>

      <div className="rounded-xl bg-surface p-[22px] text-ink">
        <h3 className="mb-1 text-lg font-bold">Inscrire mon établissement</h3>
        <p className="mb-3.5 text-[13px] text-ink-secondary">Un conseiller Staydine vous rappelle sous 24 h.</p>

        {sent ? (
          <Alert>
            <CheckCircle2 size={16} className="shrink-0" /> Demande enregistrée pour {name}. Nous vous
            recontactons très vite.
          </Alert>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim() && contact.trim()) setSent(true);
            }}
          >
            <Field label="Nom de l’établissement">
              <Input
                placeholder="Ex. Hôtel Terrou-Bi ou Le Lagon"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="Type d’établissement" group>
              <div className="flex flex-wrap gap-1.5">
                <Chip active={type === 'hotel'} onClick={() => setType('hotel')}>
                  Hôtel
                </Chip>
                <Chip active={type === 'restaurant'} onClick={() => setType('restaurant')}>
                  Restaurant
                </Chip>
              </div>
            </Field>
            <Field label="Téléphone ou email professionnel">
              <Input
                placeholder="+221 77 ... ou contact@etablissement.sn"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                required
              />
            </Field>
            <Button type="submit" variant="secondary" block>
              Demander l’inscription
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
