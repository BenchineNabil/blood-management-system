import db from '../config/db.js';
import { env } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import { signToken } from '../utils/jwt.js';
import { comparePassword, compareAgainstDummy, hashPassword } from '../utils/password.js';


const USER_TABLE = 'users';
const COLS = {
  id: 'user_id',
  email: 'email',
  username: 'username',
  fullName: 'fullname',
  passwordHash: 'hashedpassword',
  role: 'role',
};

export const ROLES = ['Admin', 'Infirmier', 'Gestionnaire'];

const PUBLIC_FIELDS = `${COLS.id} AS id, ${COLS.email} AS email, ${COLS.username} AS username, ${COLS.fullName} AS name, ${COLS.role} AS role`;

const toPublicUser = ({ id, email, name, role }) => ({ id, email, name, role });

export async function login({ email, password, rememberMe }) {
  const row = db
    .prepare(
      `SELECT ${PUBLIC_FIELDS}, ${COLS.passwordHash} AS passwordHash
       FROM ${USER_TABLE} WHERE ${COLS.email} = ? COLLATE NOCASE`
    )
    .get(email);

  let ok = false;
  if (row) {
    ok = await comparePassword(password, row.passwordHash);
  } else {
    await compareAgainstDummy(password);
  }

  if (!ok) throw new ApiError(401, 'Identifiant ou mot de passe incorrect.');

  const expiresIn = rememberMe ? env.jwtRememberExpiresIn : env.jwtExpiresIn;
  return { token: signToken(row.id, expiresIn), user: toPublicUser(row) };
}

export function getUserById(id) {
  const row = db.prepare(`SELECT ${PUBLIC_FIELDS} FROM ${USER_TABLE} WHERE ${COLS.id} = ?`).get(id);
  return row ? toPublicUser(row) : null;
}

// There is no register route: accounts are created from the command line
// (npm run create-user, or npm run seed:demo for local testing).
export async function createUser({ email, username, fullName, password, role = 'Infirmier' }) {
  if (!email || !username || !fullName || !password) throw new Error('All fields are required');
  if (!ROLES.includes(role)) throw new Error(`Role must be one of: ${ROLES.join(', ')}`);
  if (password.length < 10 || password.length > 72) {
    throw new Error('Password must be 10 to 72 characters');
  }
  await insertUser({ email, username, fullName, password, role });
}

export async function insertUser({ email, username, fullName, password, role }) {
  db.prepare(
    `INSERT INTO ${USER_TABLE} (${COLS.email}, ${COLS.username}, ${COLS.fullName}, ${COLS.passwordHash}, ${COLS.role})
     VALUES (?, ?, ?, ?, ?)`
  ).run(email.trim().toLowerCase(), username.trim(), fullName.trim(), await hashPassword(password), role);
}
