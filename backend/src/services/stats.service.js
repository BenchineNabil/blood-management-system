import db from '../config/db.js';

// Counts bags collected between the two dates.
export function getStats(du, au) {
  const query = (select, extra = '') => db.prepare(`
    SELECT ${select}, COUNT(*) AS count FROM blood_units u
    JOIN donations dn ON dn.donation_id = u.donation_id
    JOIN donors dr ON dr.donor_id = dn.donor_id
    WHERE u.collection_date BETWEEN ? AND ? ${extra}
    GROUP BY ${select.replace(/ AS \w+/g, '')}
  `).all(du, au);

  return {
    parService: query('u.service AS service', 'AND u.issue_date IS NOT NULL'),
    parSite: query('u.site AS site'),
    parSiteEtSexe: query('u.site AS site, dr.sex AS sexe'),
  };
}
