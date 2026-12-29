import db from '../config/db.js';

export function getShelfLife() {
  const row = db.prepare("SELECT value FROM settings WHERE key = 'dureePeremptionJours'").get();
  return Number(row?.value) || 35;
}

export function setShelfLife(days) {
  db.prepare(`
    INSERT INTO settings (key, value) VALUES ('dureePeremptionJours', ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(String(days));
  return days;
}
