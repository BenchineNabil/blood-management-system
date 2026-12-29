// Creates the demo accounts listed on the login page. Their passwords are public:
// use them for local testing only, never with real donor data.
import db from '../src/config/db.js';
import { insertUser } from '../src/services/auth.service.js';

const users = [
  { email: 'elena@hemocare.dz', fullName: 'Elena Gilbert', password: 'admin123', role: 'Admin' },
  { email: 'karim@hemocare.dz', fullName: 'Karim Mansouri', password: 'infirmier', role: 'Infirmier' },
  { email: 'nadia@hemocare.dz', fullName: 'Nadia Belkhir', password: 'gestion', role: 'Gestionnaire' },
];

const exists = db.prepare('SELECT 1 FROM users WHERE email = ?');
for (const user of users) {
  if (exists.get(user.email)) continue;
  await insertUser({ ...user, username: user.email.split('@')[0] });
  console.log(`Demo user created: ${user.email}`);
}
