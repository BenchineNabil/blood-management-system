// Usage (PowerShell): $env:U_EMAIL="a@b.dz"; $env:U_FULL="Prénom Nom"; $env:U_PASS="..."; $env:U_ROLE="Admin"; npm run create-user
// Usage (bash):       U_EMAIL=a@b.dz U_FULL="Prénom Nom" U_PASS=... U_ROLE=Admin npm run create-user
import { createUser } from '../src/services/auth.service.js';

const { U_EMAIL: email, U_FULL: fullName, U_PASS: password, U_ROLE: role, U_NAME } = process.env;

try {
  await createUser({ email, fullName, password, role, username: U_NAME || email?.split('@')[0] });
  console.log(`User created: ${email}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
