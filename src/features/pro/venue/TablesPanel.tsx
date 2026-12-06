import { Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractError } from '../../../api/client';
import { deleteHostTable, fetchHostTables } from '../../../api/tables';
import { Alert, Badge, Button, ConfirmModal } from '../../../components/ui';
import { AREA_ORDER, areaName } from '../../../lib/areas';
import { formatFCFA } from '../../../lib/utils';
import { describeRule } from '../../../lib/paymentPolicy';
import type { HostTable } from '../../../types';
import { TableFormModal } from './TableFormModal';

function TableRow({ table, onEdit, onDelete }: { table: HostTable; onEdit: () => void; onDelete: () => void }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
      <div>
        <p className="font-semibold text-ink">Table n° {table.table_number}</p>
        <p className="inline-flex items-center gap-1 text-xs text-ink-secondary">
          <Users size={12} /> {table.capacity} pers.
          {table.min_guests ? ` · dès ${table.min_guests} pers.` : ''}
          {table.supplement ? ` · + ${formatFCFA(table.supplement)}` : ''}
          {table.payment_policy && table.payment_policy !== 'on_site'
            ? ` · ${describeRule({ policy: table.payment_policy, depositPerGuest: table.deposit_per_guest }, 0, 1)}`
            : ''}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onEdit}>
          Modifier
        </Button>
        <Button variant="danger" onClick={onDelete}>
          Supprimer
        </Button>
      </div>
    </li>
  );
}

/** Restaurant tables grouped by dining area (main room, VIP room, private room): add, edit, delete. */
export function TablesPanel({ restaurantId }: { restaurantId: number }) {
  const [tables, setTables] = useState<HostTable[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<HostTable | 'new' | null>(null);
  const [deleting, setDeleting] = useState<HostTable | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setTables(await fetchHostTables(restaurantId));
    } catch (err) {
      setLoadError(extractError(err, 'Impossible de charger les tables.'));
    }
  }, [restaurantId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const saved = (table: HostTable) => {
    setEditing(null);
    // Reload: the order (main → vip → private) and shared room details come from the server.
    setTables((list) => (list ?? []).filter((t) => t.id !== table.id).concat(table));
    void load();
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setError('');
    try {
      await deleteHostTable(deleting.id);
      setTables((list) => (list ?? []).filter((t) => t.id !== deleting.id));
    } catch (err) {
      setError(extractError(err, 'Suppression impossible.'));
    } finally {
      setDeleteBusy(false);
      setDeleting(null);
    }
  };

  if (loadError) {
    return (
      <Alert tone="danger" className="justify-between">
        <span>{loadError}</span>
        <Button variant="ghost" onClick={() => void load()}>
          Réessayer
        </Button>
      </Alert>
    );
  }
  if (!tables) return <p className="text-sm text-ink-secondary">Chargement…</p>;

  const groups = AREA_ORDER.map((area) => ({ area, items: tables.filter((t) => t.area === area) })).filter((g) => g.items.length);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-secondary">
          Répartissez vos tables entre la salle principale, la salle VIP et la salle privée. Les clients choisissent l’espace en réservant.
        </p>
        <Button onClick={() => setEditing('new')}>Ajouter une table</Button>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {groups.length === 0 ? <p className="text-sm text-ink-secondary">Aucune table pour l’instant.</p> : null}

      {groups.map(({ area, items }) => {
        const label = areaName(area, items.find((t) => t.label)?.label);
        const description = items.find((t) => t.description)?.description;
        return (
          <section key={area} className="rounded border border-line bg-surface p-4">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-ink">{label}</h3>
              <Badge tone="subtle">
                {items.length} table{items.length > 1 ? 's' : ''} · jusqu’à {Math.max(...items.map((t) => t.capacity))} pers.
              </Badge>
            </div>
            {description ? <p className="text-xs text-ink-secondary">{description}</p> : null}
            <ul className="mt-2">
              {items.map((t) => (
                <TableRow
                  key={t.id}
                  table={t}
                  onEdit={() => setEditing(t)}
                  onDelete={() => {
                    setError('');
                    setDeleting(t);
                  }}
                />
              ))}
            </ul>
          </section>
        );
      })}

      {editing ? (
        <TableFormModal
          restaurantId={restaurantId}
          table={editing === 'new' ? null : editing}
          tables={tables}
          onSaved={saved}
          onClose={() => setEditing(null)}
        />
      ) : null}

      {deleting ? (
        <ConfirmModal
          title={`Supprimer la table n° ${deleting.table_number} ?`}
          message="La table ne sera plus proposée à la réservation. Impossible si des réservations à venir y sont attachées."
          confirmLabel="Supprimer"
          busy={deleteBusy}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
}
