import { ArrowRight } from 'lucide-react';
import { Button } from './ui';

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

/** Partner full-bleed background banner with direct CTA to /ajouter-etablissement. */
export function PartnerSection({ onAddEstablishment }: { onAddEstablishment: () => void }) {
  return (
    <section
      id="partenaires"
      className="relative mt-11 overflow-hidden rounded-2xl bg-espresso text-white"
    >
      <img
        src="/images/partner-hospitality.jpg"
        alt="Accueil hôtelier partenaire Staydine au Sénégal"
        className="absolute inset-0 size-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-espresso/90 via-espresso/65 to-espresso/25" />

      <div className="relative z-10 max-w-[560px] px-7 py-12 sm:px-12 sm:py-16">
        <h2 className="text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-white sm:text-[34px]">
          Vous gérez un hôtel ou un restaurant ?
        </h2>
        <p className="mt-3.5 text-sm leading-relaxed text-white/90 sm:text-[15px]">
          Rejoignez Staydine pour recevoir des réservations directes, proposer la pré-commande à table et
          accueillir vos clients avec un simple scan de Pass QR. Mise en ligne accompagnée en moins de 48 h,
          sans frais d’installation.
        </p>
        <div className="mt-6">
          <Button variant="white" size="lg" onClick={onAddEstablishment}>
            Ajouter mon établissement <ArrowRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}
