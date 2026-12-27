import { useState, useEffect } from 'react';
import { bagService } from '@/services/bagService';
import { donorService } from '@/services/donorService';
import { donationService } from '@/services/donationService';
import { addDays, formatDate, today } from '@/utils/dates';
import { BLOOD_GROUPS } from '@/types';
import type { BagAPI, DonorAPI, DonationAPI } from '@/types';
import { PageTitle, ErrorMessage } from '@/components/shared';
import { Icon } from '@/components/Icon';
import type { Screen } from '@/App';
import { NotifyPanel, useOverdueCount } from '@/components/NotifyPanel';

export function TableauDeBord({ navigate }: { navigate: (s: Screen) => void }) {
  const [showNotify, setShowNotify] = useState(false);
  const overdueCount = useOverdueCount(90);
  const [data, setData] = useState<{ bags: BagAPI[]; donors: DonorAPI[]; donations: DonationAPI[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([bagService.getAll(), donorService.getAll(), donationService.getAll()])
      .then(([bags, donors, donations]) => setData({ bags, donors, donations }))
      .catch((e: Error) => setError(e.message));
  }, []);

  const bags = data?.bags ?? [];
  const available = bags.filter(b => b.status === 'Disponible');
  const expired = bags.filter(b => b.status === 'Périmé');
  const weekAgo = addDays(today(), -7);
  // Figures show "…" until loaded, so that zero always means zero.
  const show = (n: number) => (data ? String(n) : '…');

  const activity = [
    ...bags.map(b => ({ title: 'Nouveau prélèvement', date: b.datePrelevement, numero: b.numero })),
    ...bags.flatMap(b => (b.dateSortie ? [{ title: 'Poche sortie', date: b.dateSortie, numero: b.numero }] : [])),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  return (
    <>
      <PageTitle
        title="Tableau de bord"
        subtitle="Aperçu de l'activité du service de transfusion."
        action={
          <div className="flex gap-2">
            <button
              className="secondary"
              onClick={() => setShowNotify(true)}
              style={{ position: 'relative' }}
            >
              <Icon name="bell" size={16} />
              Notifier les donneurs
              {overdueCount > 0 && (
                <em style={{
                  position: 'absolute', top: -6, right: -6, minWidth: 18, height: 18,
                  borderRadius: 9, background: '#c62e3a', color: '#fff',
                  fontSize: 10, fontWeight: 700, display: 'flex',
                  alignItems: 'center', justifyContent: 'center', padding: '0 4px',
                }}>
                  {overdueCount}
                </em>
              )}
            </button>
            <button className="primary" onClick={() => navigate('Registre des poches')}>
              <Icon name="plus" size={17} /> Nouveau prélèvement
            </button>
          </div>
        }
      />
      {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
      <div className="grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
        {(
          [
            ['Poches disponibles', show(available.length), `${show(available.filter(b => b.datePrelevement >= weekAgo).length)} prélevées depuis 7 jours`, 'drop', 'red'],
            ["Prélèvements aujourd'hui", show(data?.donations.filter(d => d.donation_date.startsWith(today())).length ?? 0), formatDate(today()), 'plus', 'violet'],
            ['Poches périmées', show(expired.length), 'à traiter', 'alert', 'amber'],
            ['Donneurs enregistrés', show(data?.donors.length ?? 0), `${show(data?.donors.filter(d => d.created_at.startsWith(today().slice(0, 7))).length ?? 0)} ce mois`, 'users', 'blue'],
          ] as const
        ).map(([label, value, note, icon, color]) => (
          <div className="stat-card" key={label}>
            <div className={`stat-icon ${color}`}>
              <Icon name={icon} size={20} />
            </div>
            <p className="text-sm font-medium text-slate-500">{label}</p>
            <strong>{value}</strong>
            <span>{note}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-[1.35fr_.65fr] gap-5 max-lg:grid-cols-1">
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2>Disponibilité par groupe</h2>
              <p className="section-subtitle">Poches disponibles par groupe sanguin</p>
            </div>
            <button className="text-button" onClick={() => navigate('Registre des poches')}>
              Voir registre <Icon name="arrow" size={15} />
            </button>
          </div>
          <div className="mt-7 grid grid-cols-4 gap-3 max-sm:grid-cols-2">
            {BLOOD_GROUPS.map(type => (
              <div className="blood-tile" key={type}>
                <span>{type}</span>
                <strong>{show(available.filter(b => b.groupage === type).length)}</strong>
                <small>poches</small>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h2>Activité récente</h2>
          <p className="section-subtitle">Derniers mouvements enregistrés</p>
          <div className="mt-5 space-y-5">
            {data && activity.length === 0 && <p className="text-sm text-slate-400">Aucune activité.</p>}
            {activity.map(({ title, date, numero }) => (
              <div className="activity" key={`${title}-${numero}`}>
                <div className="activity-icon red">
                  <Icon name="drop" size={16} />
                </div>
                <div>
                  <p>{title}</p>
                  <span>{numero} · {formatDate(date)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showNotify && <NotifyPanel onClose={() => setShowNotify(false)} />}
    </>
  );
}
