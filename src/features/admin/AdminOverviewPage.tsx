import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  CreditCard,
  Percent,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractError } from '../../api/client';
import {
  adminVenueAction,
  fetchAdminReservations,
  fetchAdminUsers,
  fetchAdminVenues,
  fetchCommissionStatement,
} from '../../api/spaces';
import { Alert, Badge } from '../../components/ui';
import { formatFCFA, todayISO } from '../../lib/utils';
import {
  RESERVATION_STATUS_LABELS,
  type AdminReservation,
  type AdminVenue,
  type ApiReservationStatus,
  type CommissionStatement,
} from '../../shared/apiContract';

const STATUS_TONE: Record<ApiReservationStatus, 'ok' | 'warning' | 'danger' | 'subtle'> = {
  pending: 'warning',
  availability_checked: 'warning',
  payment_pending: 'warning',
  confirmed: 'ok',
  completed: 'ok',
  cancelled: 'danger',
  no_show: 'danger',
};

const monthStart = () => `${todayISO().slice(0, 8)}01`;

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
  to,
}: {
  label: string;
  value: string;
  sub: string;
  icon: typeof Building2;
  accent: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col justify-between rounded border border-[#E8EEF5] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] transition-all hover:-translate-y-0.5 hover:border-[#2F80ED]/40 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold text-[#64748B]">{label}</span>
        <span className={`grid size-10 shrink-0 place-items-center rounded ${accent}`}>
          <Icon size={18} />
        </span>
      </div>
      <div className="mt-3">
        <div className="text-[26px] font-extrabold tracking-[-0.03em] text-[#0F172A]">{value}</div>
        <p className="mt-1 text-xs font-medium text-[#94A3B8]">{sub}</p>
      </div>
    </Link>
  );
}

/** Dedicated Admin Backoffice Dashboard (/admin). */
export function AdminOverviewPage({ onPendingCountChange }: { onPendingCountChange?: (n: number) => void }) {
  const [pendingVenues, setPendingVenues] = useState<AdminVenue[]>([]);
  const [reservations, setReservations] = useState<AdminReservation[]>([]);
  const [commissions, setCommissions] = useState<CommissionStatement | null>(null);
  const [usersTotal, setUsersTotal] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Loads once on mount (`loading` starts true). State is only set after the awaits,
  // and never after unmount.
  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminVenues('pending'),
      fetchAdminReservations({}),
      fetchCommissionStatement(monthStart(), todayISO()),
      fetchAdminUsers({ page: 1 }),
    ])
      .then(([pv, res, comm, users]) => {
        if (!active) return;
        setPendingVenues(pv);
        onPendingCountChange?.(pv.length);
        setReservations(res);
        setCommissions(comm);
        setUsersTotal(users.meta.total);
      })
      .catch((err) => {
        if (active) setError(extractError(err, 'Impossible de charger les indicateurs.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onPendingCountChange]);

  const quickApprove = async (venue: AdminVenue) => {
    const key = `${venue.type}-${venue.id}`;
    setBusyKey(key);
    setError('');
    try {
      await adminVenueAction(venue.type, venue.id, 'approve');
      setPendingVenues((prev) => {
        const next = prev.filter((v) => !(v.type === venue.type && v.id === venue.id));
        onPendingCountChange?.(next.length);
        return next;
      });
    } catch (err) {
      setError(extractError(err, 'Validation impossible.'));
    } finally {
      setBusyKey(null);
    }
  };

  const quickReject = async (venue: AdminVenue) => {
    const reason = window.prompt(`Motif du refus pour "${venue.name}" :`, 'Informations incomplètes');
    if (!reason?.trim()) return;
    const key = `${venue.type}-${venue.id}`;
    setBusyKey(key);
    setError('');
    try {
      await adminVenueAction(venue.type, venue.id, 'reject', reason.trim());
      setPendingVenues((prev) => {
        const next = prev.filter((v) => !(v.type === venue.type && v.id === venue.id));
        onPendingCountChange?.(next.length);
        return next;
      });
    } catch (err) {
      setError(extractError(err, 'Refus impossible.'));
    } finally {
      setBusyKey(null);
    }
  };

  const collected = commissions?.totals.collected ?? 0;
  const staydineCommission = commissions?.totals.commission ?? 0;
  const partnerPayout = commissions?.totals.payout ?? 0;
  const commissionPct = collected > 0 ? Math.round((staydineCommission / collected) * 100) : commissions?.default_rate ?? 12;

  return (
    <div className="flex flex-col gap-6">
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="En attente de validation"
          value={loading ? '—' : String(pendingVenues.length)}
          sub={pendingVenues.length > 0 ? 'Établissements à modérer' : 'File d’attente vide'}
          icon={Clock}
          accent="bg-amber-50 text-amber-600"
          to="/admin/validation"
        />
        <KpiCard
          label="Volume encaissé (mois)"
          value={loading ? '—' : formatFCFA(collected)}
          sub={`Commission Staydine : ${formatFCFA(staydineCommission)}`}
          icon={CreditCard}
          accent="bg-[#EBF3FE] text-[#2F80ED]"
          to="/admin/paiements"
        />
        <KpiCard
          label="Réservations plateforme"
          value={loading ? '—' : String(reservations.length)}
          sub={`${reservations.filter((r) => r.status === 'confirmed').length} confirmées · ${reservations.filter((r) => r.status === 'completed').length} arrivées`}
          icon={CalendarCheck2}
          accent="bg-emerald-50 text-emerald-600"
          to="/admin/reservations"
        />
        <KpiCard
          label="Utilisateurs inscrits"
          value={loading ? '—' : String(usersTotal)}
          sub="Clients, partenaires et admins"
          icon={Users}
          accent="bg-violet-50 text-violet-600"
          to="/admin/utilisateurs"
        />
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_1fr]">
        {/* Left column: Validation queue + Recent bookings */}
        <div className="flex flex-col gap-6">
          {/* Quick Validation Queue */}
          <section className="rounded border border-[#E8EEF5] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-bold text-[#0F172A]">File de validation rapide</h2>
                <p className="text-xs text-[#64748B]">Nouveaux établissements en attente de publication</p>
              </div>
              <Link
                to="/admin/validation"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F80ED] hover:underline"
              >
                Tout voir <ArrowRight size={13} />
              </Link>
            </div>

            {loading ? (
              <p className="py-6 text-center text-sm text-[#64748B]">Chargement…</p>
            ) : pendingVenues.length === 0 ? (
              <div className="rounded border border-dashed border-[#E8EEF5] bg-[#F7F9FC] p-6 text-center">
                <CheckCircle2 size={24} className="mx-auto text-emerald-500" />
                <p className="mt-2 text-sm font-semibold text-[#0F172A]">Tout est à jour</p>
                <p className="text-xs text-[#64748B]">Aucun établissement en attente de validation.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {pendingVenues.slice(0, 4).map((v) => {
                  const key = `${v.type}-${v.id}`;
                  const busy = busyKey === key;
                  return (
                    <div
                      key={key}
                      className="flex flex-col justify-between gap-3 rounded border border-[#E8EEF5] bg-[#F7F9FC]/60 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-[#0F172A]">{v.name}</span>
                          <Badge tone="warning">
                            {v.type === 'hotels' ? 'Hôtel' : 'Restaurant'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#64748B]">
                          {v.address}, {v.city} · {v.owner ? v.owner.name : 'Propriétaire inconnu'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void quickApprove(v)}
                          className="inline-flex items-center gap-1.5 rounded bg-[#2F80ED] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1D6FE0] disabled:opacity-50"
                        >
                          <CheckCircle2 size={14} /> Publier
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void quickReject(v)}
                          className="inline-flex items-center gap-1.5 rounded bg-[#FEE2E2] px-3 py-2 text-xs font-bold text-[#EF4444] transition-colors hover:bg-[#FECACA] disabled:opacity-50"
                        >
                          <XCircle size={14} /> Refuser
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Reservations Table */}
          <section className="rounded border border-[#E8EEF5] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-bold text-[#0F172A]">Dernières réservations</h2>
                <p className="text-xs text-[#64748B]">Activité récente sur les hôtels et restaurants</p>
              </div>
              <Link
                to="/admin/reservations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F80ED] hover:underline"
              >
                Toutes les réservations <ArrowRight size={13} />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8EEF5] text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                    <th className="pb-2.5 pr-3">Code</th>
                    <th className="pb-2.5 pr-3">Établissement</th>
                    <th className="pb-2.5 pr-3">Client</th>
                    <th className="pb-2.5 pr-3">Statut</th>
                    <th className="pb-2.5 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {reservations.slice(0, 5).map((r) => (
                    <tr key={r.booking_code} className="hover:bg-[#F7F9FC]/70">
                      <td className="py-3 pr-3 font-mono text-xs font-semibold text-[#2F80ED]">
                        {r.booking_code}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[#0F172A]">{r.venue}</div>
                        <div className="text-xs text-[#94A3B8]">{r.unit}</div>
                      </td>
                      <td className="py-3 pr-3 text-xs text-[#64748B]">{r.guest.name}</td>
                      <td className="py-3 pr-3">
                        <Badge tone={STATUS_TONE[r.status] ?? 'subtle'}>
                          {RESERVATION_STATUS_LABELS[r.status] ?? r.status}
                        </Badge>
                      </td>
                      <td className="py-3 text-right font-bold text-[#0F172A]">
                        {r.amount !== null ? formatFCFA(r.amount) : '—'}
                      </td>
                    </tr>
                  ))}
                  {!loading && reservations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-xs text-[#64748B]">
                        Aucune réservation enregistrée.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right column: Financial split + Quick admin actions */}
        <div className="flex flex-col gap-6">
          <section className="rounded border border-[#E8EEF5] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#0F172A]">Répartition financière</h2>
              <span className="rounded bg-[#EBF3FE] px-2.5 py-0.5 text-xs font-bold text-[#2F80ED]">
                Mois en cours
              </span>
            </div>

            <div className="space-y-4">
              <div className="rounded bg-[#F7F9FC] p-4">
                <div className="text-xs font-semibold text-[#64748B]">Total encaissé</div>
                <div className="mt-1 text-2xl font-extrabold text-[#0F172A]">{formatFCFA(collected)}</div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#64748B]">Commission Staydine ({commissionPct}%)</span>
                  <span className="font-bold text-[#2F80ED]">{formatFCFA(staydineCommission)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded bg-[#EFF4FB]">
                  <div
                    className="h-full rounded bg-[#2F80ED]"
                    style={{ width: `${Math.min(Math.max(commissionPct, 6), 100)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#64748B]">Reversement partenaires</span>
                  <span className="font-bold text-[#0F172A]">{formatFCFA(partnerPayout)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded bg-[#EFF4FB]">
                  <div
                    className="h-full rounded bg-emerald-500"
                    style={{ width: `${Math.max(100 - commissionPct, 0)}%` }}
                  />
                </div>
              </div>
            </div>

            <Link
              to="/admin/commissions"
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded bg-[#2F80ED] text-xs font-bold text-white shadow-[0_6px_16px_rgba(47,128,237,0.22)] transition-colors hover:bg-[#1D6FE0]"
            >
              <Percent size={15} /> Gérer les commissions
            </Link>
          </section>

          <section className="rounded border border-[#E8EEF5] bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
            <h2 className="mb-3 text-[16px] font-bold text-[#0F172A]">Actions rapides</h2>
            <div className="flex flex-col gap-2">
              {[
                { to: '/admin/etablissements', icon: Building2, title: 'Modérer les établissements', desc: 'Publier, suspendre ou consulter les fiches' },
                { to: '/admin/reclamations', icon: ShieldAlert, title: 'Traiter les réclamations', desc: 'Résoudre les litiges et déclencher un remboursement' },
                { to: '/admin/paiements', icon: CreditCard, title: 'Exporter les paiements CSV', desc: 'Comptabilité et suivi des remboursements' },
                { to: '/admin/utilisateurs', icon: Users, title: 'Gérer les comptes & rôles', desc: 'Promouvoir un hôte ou suspendre un compte' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-3 rounded border border-[#E8EEF5] p-3 transition-colors hover:border-[#2F80ED]/40 hover:bg-[#F7F9FC]"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded bg-[#EBF3FE] text-[#2F80ED]">
                    <item.icon size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#0F172A]">{item.title}</div>
                    <div className="truncate text-[11px] text-[#64748B]">{item.desc}</div>
                  </div>
                  <ArrowRight size={14} className="shrink-0 text-[#94A3B8]" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
