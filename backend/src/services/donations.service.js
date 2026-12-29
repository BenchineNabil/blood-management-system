import db from '../config/db.js';
import ApiError from '../utils/ApiError.js';

const FIELDS = 'donation_id, donor_id, donation_date';

export function getAllDonations() {
  return db.prepare(`SELECT ${FIELDS} FROM donations ORDER BY donation_date DESC, donation_id DESC`).all();
}

export function getDonation(donationId) {
  const donation = db.prepare(`SELECT ${FIELDS} FROM donations WHERE donation_id = ?`).get(donationId);
  if (!donation) throw new ApiError(404, 'Don introuvable.');
  return donation;
}

export function createDonation({ donor_id, donation_date }) {
  if (!db.prepare('SELECT 1 FROM donors WHERE donor_id = ?').get(donor_id)) {
    throw new ApiError(404, 'Aucun donneur trouvé avec ce code.');
  }
  const result = db.prepare('INSERT INTO donations (donor_id, donation_date) VALUES (?, ?)')
    .run(donor_id, donation_date);
  return getDonation(Number(result.lastInsertRowid));
}
