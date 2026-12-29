import db from '../config/db.js';
import ApiError from '../utils/ApiError.js';
import { addDays, latestToday, todayISO } from '../utils/dates.js';
import { getShelfLife } from './settings.service.js';

// A bag is a blood_units row plus its donation and donor.
const SELECT = `
  SELECT u.unit_id, u.numero, u.collection_date, u.expiration_date, u.blood_type,
         u.status, u.site, u.donation_type, u.issue_date, u.service,
         dn.donor_id, dr.date_of_birth, dr.sex
  FROM blood_units u
  JOIN donations dn ON dn.donation_id = u.donation_id
  JOIN donors dr ON dr.donor_id = dn.donor_id`;

// The database stores "O+" and English statuses; the UI uses "O Pos" and French.
const toGroup = (type) => type.replace('+', ' Pos').replace('-', ' Nég');
const toType = (group) => group.replace(' Pos', '+').replace(' Nég', '-');

function toStatus(row) {
  if (row.issue_date || row.status === 'USED' || row.status === 'DISCARDED') return 'Sorti';
  if (row.status === 'EXPIRED' || row.expiration_date < todayISO()) return 'Périmé';
  return 'Disponible';
}

const toBag = (row) => ({
  id: row.unit_id,
  numero: row.numero ?? `${row.unit_id}/${row.collection_date.slice(0, 4)}`,
  datePrelevement: row.collection_date,
  dateNaissance: row.date_of_birth,
  sexe: row.sex,
  site: row.site ?? 'Fixe',
  type: row.donation_type ?? 'Occ',
  groupage: toGroup(row.blood_type),
  datePeremption: row.expiration_date,
  dateSortie: row.issue_date,
  service: row.service,
  status: toStatus(row),
  donorId: row.donor_id,
});

export function getAllBags() {
  return db.prepare(`${SELECT} ORDER BY u.unit_id`).all().map(toBag);
}

function getRow(unitId) {
  const row = db.prepare(`${SELECT} WHERE u.unit_id = ?`).get(unitId);
  if (!row) throw new ApiError(404, 'Poche introuvable.');
  return row;
}

// Keeps the number shown in the form unless someone else has just taken it.
function reserveNumero(wanted, year) {
  if (wanted && !db.prepare('SELECT 1 FROM blood_units WHERE numero = ?').get(wanted)) return wanted;
  const { max } = db.prepare('SELECT MAX(CAST(numero AS INTEGER)) AS max FROM blood_units').get();
  return `${(max ?? 0) + 1}/${year}`;
}

// Creates the donation and its bag together, so neither can exist alone.
export const createBag = db.transaction((data) => {
  const donor = db.prepare('SELECT * FROM donors WHERE donor_id = ?').get(data.donorId);
  if (!donor) throw new ApiError(404, 'Aucun donneur trouvé avec ce code.');
  if (data.datePrelevement > latestToday()) {
    throw new ApiError(400, 'La date de prélèvement ne peut pas être dans le futur.');
  }

  const bloodType = donor.blood_type ?? (data.groupage && toType(data.groupage));
  if (!bloodType) throw new ApiError(400, 'Groupe sanguin du donneur manquant.');

  const donationId = db.prepare('INSERT INTO donations (donor_id, donation_date) VALUES (?, ?)')
    .run(donor.donor_id, data.datePrelevement).lastInsertRowid;

  const unitId = db.prepare(`
    INSERT INTO blood_units
      (donation_id, numero, blood_type, collection_date, expiration_date, volume_ml, site, donation_type)
    VALUES (?, ?, ?, ?, ?, 450, ?, ?)
  `).run(
    donationId,
    reserveNumero(data.numero, data.datePrelevement.slice(0, 4)),
    bloodType,
    data.datePrelevement,
    addDays(data.datePrelevement, getShelfLife()),
    data.site,
    data.type,
  ).lastInsertRowid;

  return toBag(getRow(unitId));
});

// Service "Périmé" means the bag is thrown away; anything else is a transfusion issue.
export const issueBag = db.transaction((unitId, { dateSortie, service }) => {
  const row = getRow(unitId);
  const disposal = service === 'Périmé';

  if (toStatus(row) === 'Sorti') throw new ApiError(409, 'Cette poche est déjà sortie.');
  if (dateSortie < row.collection_date) {
    throw new ApiError(400, 'La date de sortie précède la date de prélèvement.');
  }
  if (dateSortie > latestToday()) {
    throw new ApiError(400, 'La date de sortie ne peut pas être dans le futur.');
  }
  // Checked against today as well, so a back-dated entry cannot release an expired bag.
  if (!disposal && (toStatus(row) === 'Périmé' || dateSortie > row.expiration_date)) {
    throw new ApiError(409, 'Poche périmée : elle ne peut être sortie que vers « Périmé ».');
  }

  const status = disposal ? 'DISCARDED' : 'USED';
  db.prepare('UPDATE blood_units SET status = ?, issue_date = ?, service = ? WHERE unit_id = ?')
    .run(status, dateSortie, service, unitId);
  db.prepare(`
    INSERT INTO blood_unit_movements (unit_id, movement_type, movement_date, destination)
    VALUES (?, ?, ?, ?)
  `).run(unitId, status, dateSortie, service);

  return toBag(getRow(unitId));
});
