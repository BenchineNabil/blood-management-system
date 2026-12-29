// Creates the SQLite database, the login accounts and sample data.
//   npm run setup                 accounts + sample data
//   npm run setup -- --no-data    accounts only (for real use)
//   npm run setup -- --reset      start over; the old database is kept as a backup
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

if (!existsSync('.env')) {
  const example = readFileSync('.env.example', 'utf8');
  writeFileSync('.env', example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`));
}
dotenv.config({ quiet: true });

const dbFile = path.resolve(root, process.env.DB_PATH || '../database/hemocare.db');

if (process.argv.includes('--reset') && existsSync(dbFile)) {
  const suffix = `.backup-${Date.now()}`;
  for (const extra of ['', '-wal', '-shm']) {
    if (existsSync(dbFile + extra)) renameSync(dbFile + extra, dbFile + suffix + extra);
  }
  console.log(`Old database kept as ${dbFile + suffix}`);
}

const { default: db } = await import('../src/config/db.js');
const { insertUser } = await import('../src/services/auth.service.js');
const { comparePassword } = await import('../src/utils/password.js');
const { createDonor } = await import('../src/services/donors.service.js');
const { createBag, issueBag } = await import('../src/services/bags.service.js');
const { addDays, todayISO } = await import('../src/utils/dates.js');

// Remove the old demo accounts if they still have their public passwords.
for (const [email, password] of [['elena@hemocare.dz', 'admin123'], ['karim@hemocare.dz', 'infirmier'], ['nadia@hemocare.dz', 'gestion']]) {
  const user = db.prepare('SELECT user_id, hashedpassword FROM users WHERE email = ?').get(email);
  if (user && (await comparePassword(password, user.hashedpassword))) {
    db.prepare('DELETE FROM users WHERE user_id = ?').run(user.user_id);
    console.log(`Removed demo account ${email}`);
  }
}

const accounts = [
  { email: 'admin@hemocare.dz', fullName: 'Administrateur Principal', role: 'Admin' },
  { email: 'infirmier@hemocare.dz', fullName: 'Compte Infirmier', role: 'Infirmier' },
  { email: 'gestion@hemocare.dz', fullName: 'Compte Gestionnaire', role: 'Gestionnaire' },
];

for (const account of accounts) {
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(account.email)) {
    console.log(`${account.email} already exists, password unchanged`);
    continue;
  }
  const password = randomBytes(9).toString('base64url');
  await insertUser({ ...account, password, username: account.email.split('@')[0] });
  const line = `${account.role.padEnd(13)} ${account.email.padEnd(24)} ${password}`;
  appendFileSync('credentials.txt', line + '\n');
  console.log(line);
}

if (process.argv.includes('--no-data')) {
  console.log('No sample data added.');
} else if (db.prepare('SELECT 1 FROM donors LIMIT 1').get()) {
  console.log('The database already has donors, no sample data added.');
} else {
  // Invented people, for trying the application.
  const people = [
    ['Amina', 'Benali', 'F', 'O+'], ['Karim', 'Mansouri', 'M', 'A+'], ['Fatima', 'Zerrouki', 'F', 'B-'],
    ['Youcef', 'Hamidi', 'M', 'AB+'], ['Nadia', 'Belkhir', 'F', 'O-'], ['Omar', 'Khaldi', 'M', 'A-'],
    ['Lila', 'Aoudia', 'F', 'B+'], ['Rafik', 'Boumaza', 'M', 'AB-'], ['Soraya', 'Mekki', 'F', 'O+'],
    ['Bilal', 'Rahmani', 'M', 'A+'], ['Zineb', 'Abboud', 'F', 'B+'], ['Hamza', 'Ferhat', 'M', 'O-'],
  ];
  const services = ['Clinique', 'EH', 'Urgences Médico-Chir', 'Médecine Infantile'];
  const today = todayISO();

  db.transaction(() => {
    people.forEach(([first_name, last_name, sex, blood_type], i) => {
      const donor = createDonor({
        first_name, last_name, sex, blood_type,
        date_of_birth: `${1972 + i * 2}-${String(i + 1).padStart(2, '0')}-15`,
        address: 'Adresse fictive, Alger', phone: '0000000000',
      });
      // Collections spread from 2 to 57 days ago: some bags are already expired.
      const collected = addDays(today, -(2 + i * 5));
      const bag = createBag({
        donorId: donor.donor_id, datePrelevement: collected,
        site: i % 2 ? 'Mobile' : 'Fixe', type: i % 3 ? 'Rég' : 'Occ',
      });
      if (i % 4 === 1 && bag.status === 'Disponible') issueBag(bag.id, { dateSortie: addDays(collected, 1), service: services[i % services.length] });
    });
  })();
  console.log(`Added ${people.length} sample donors and their bags.`);
}

console.log(`\nDatabase: ${dbFile}\nPasswords of new accounts are saved in backend/credentials.txt`);
db.close();
