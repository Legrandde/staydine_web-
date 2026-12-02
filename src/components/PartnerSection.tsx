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

/** Partner editorial showcase with direct CTA to /ajouter-etablissement. */
export function PartnerSection({ onAddEstablishment }: { onAddEstablishment: () => void }) {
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

      <div className="flex flex-col justify-center rounded-xl bg-surface p-7 text-ink sm:p-8">
        <h2 className="text-[24px] leading-[1.18] font-extrabold tracking-[-0.02em] text-ink">
          Vous gérez un hôtel ou un restaurant ?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          Rejoignez Staydine pour recevoir des réservations directes, proposer la pré-commande à table et
          accueillir vos clients avec un simple scan de Pass QR. Mise en ligne accompagnée en moins de 48 h,
          sans frais d’installation.
        </p>
        <div className="mt-6">
          <Button variant="secondary" size="lg" onClick={onAddEstablishment}>
            Ajouter mon établissement <ArrowRight size={16} />
          </Button>
        </div>
      </div>
    </section>
  );
}
