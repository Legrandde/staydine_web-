import { CheckCircle2, Mail } from 'lucide-react';
import { useState } from 'react';
import { readStorage, writeStorage } from '../lib/utils';
import { Alert, Button, Chip, Field, Input } from './ui';

interface PartnerLead {
  id: string;
  name: string;
  type: 'hotel' | 'restaurant';
  contact: string;
  createdAt: string;
}

const PARTNER_LEADS_KEY = 'staydine_web_partner_leads';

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
        <Button variant="secondary" onClick={onOpenAuth}>
          Se connecter
        </Button>
        <Button variant="white" onClick={onOpenAuth}>
          Créer un compte
        </Button>
      </div>
    </section>
  );
}

/** B2B lead capture for hotels and restaurants with editorial hospitality visual. */
export function PartnerSection({ onOpenProSpace: _onOpenProSpace }: { onOpenProSpace?: () => void }) {
  void _onOpenProSpace;
  const [name, setName] = useState('');
  const [type, setType] = useState<'hotel' | 'restaurant'>('hotel');
  const [contact, setContact] = useState('');
  const [submitted, setSubmitted] = useState<PartnerLead | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    if (!cleanName || !cleanContact) return;
    const lead: PartnerLead = {
      id: `lead-${Date.now()}`,
      name: cleanName,
      type,
      contact: cleanContact,
      createdAt: new Date().toISOString(),
    };
    const prev = readStorage<PartnerLead[]>(PARTNER_LEADS_KEY, []);
    writeStorage(PARTNER_LEADS_KEY, [lead, ...prev]);
    setSubmitted(lead);
  };

  const mailtoHref = submitted
    ? `mailto:partenaires@staydine.sn?subject=${encodeURIComponent(
        `Demande partenariat ${submitted.type === 'hotel' ? 'Hôtel' : 'Restaurant'} - ${submitted.name}`
      )}&body=${encodeURIComponent(
        `Bonjour l'équipe Staydine,\n\nÉtablissement : ${submitted.name}\nType : ${
          submitted.type === 'hotel' ? 'Hôtel' : 'Restaurant'
        }\nContact : ${submitted.contact}\n`
      )}`
    : '';

  return (
    <section
      id="partenaires"
      className="mt-11 grid grid-cols-1 items-stretch gap-7 rounded-2xl bg-espresso p-6 text-white sm:p-8 lg:grid-cols-[1.1fr_0.9fr]"
    >
      <div className="overflow-hidden rounded-xl bg-espresso-hover">
        <img
          src="/images/partner-hospitality.jpg"
          alt="Accueil hôtelier partenaire Staydine au Sénégal"
          className="h-full min-h-[280px] w-full object-cover"
        />
      </div>

      <div className="flex flex-col justify-center rounded-xl bg-surface p-6 text-ink">
        <h3 className="mb-1 text-lg font-bold">Inscrire mon établissement</h3>
        <p className="mb-4 text-[13px] text-ink-secondary">Un conseiller Staydine vous rappelle sous 24 h.</p>

        {submitted ? (
          <div className="flex flex-col gap-3">
            <Alert>
              <CheckCircle2 size={16} className="shrink-0" /> Demande enregistrée pour {submitted.name}.
            </Alert>
            <div className="flex flex-wrap gap-2">
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-1.5 rounded-md bg-espresso px-3.5 py-2 text-xs font-semibold text-white hover:bg-espresso-hover"
              >
                <Mail size={14} /> Envoyer par email
              </a>
              <Button
                variant="linen"
                size="xs"
                onClick={() => {
                  setSubmitted(null);
                  setName('');
                  setContact('');
                }}
              >
                Nouvelle demande
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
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
