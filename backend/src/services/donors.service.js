import db from '../config/db.js';
import ApiError from '../utils/ApiError.js';

// Exactly the DonorAPI shape declared by the frontend.
const FIELDS = `donor_id, first_name, last_name, date_of_birth, sex, address, phone,
  blood_type, strftime('%Y-%m-%dT%H:%M:%SZ', created_at) AS created_at`;

export function getAllDonors() {
  return db.prepare(`SELECT ${FIELDS} FROM donors ORDER BY donor_id`).all();
}

export function getDonor(donorId) {
  const donor = db.prepare(`SELECT ${FIELDS} FROM donors WHERE donor_id = ?`).get(donorId);
  if (!donor) throw new ApiError(404, 'Aucun donneur trouvé avec ce code.');
  return donor;
}

export function createDonor(data) {
  const result = db.prepare(`
    INSERT INTO donors (first_name, last_name, date_of_birth, sex, address, phone, blood_type)
    VALUES (@first_name, @last_name, @date_of_birth, @sex, @address, @phone, @blood_type)
  `).run({ address: '', phone: '', blood_type: null, ...data });
  return getDonor(Number(result.lastInsertRowid));
}

export function updateDonor(donorId, changes) {
  const donor = { ...getDonor(donorId), ...changes };
  db.prepare(`
    UPDATE donors SET first_name = @first_name, last_name = @last_name,
      date_of_birth = @date_of_birth, sex = @sex, address = @address,
      phone = @phone, blood_type = @blood_type
    WHERE donor_id = @donor_id
  `).run(donor);
  return getDonor(donorId);
}

export function getDonorDonations(donorId) {
  getDonor(donorId);
  // Oldest first: the donor page numbers the rows 1, 2, 3…
  return db.prepare(`
    SELECT donation_id, donor_id, donation_date FROM donations
    WHERE donor_id = ? ORDER BY donation_date, donation_id
  `).all(donorId);
}
