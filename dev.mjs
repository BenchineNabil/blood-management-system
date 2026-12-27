// Starts the backend and the frontend together.
//   node dev.mjs            web app on http://localhost:8443
//   node dev.mjs electron   desktop app (development)
//   node dev.mjs build      desktop installer (the backend must run when it is used)
// First time: create the database with  cd backend && npm install && npm run setup
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const backend = join(root, 'backend');
const frontend = join(root, 'frontend');
const envFile = join(backend, '.env');

if (!existsSync(envFile)) {
  const example = readFileSync(join(backend, '.env.example'), 'utf8');
  writeFileSync(envFile, example.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(48).toString('hex')}`));
  console.log('Created backend/.env');
}

const port = readFileSync(envFile, 'utf8').match(/^PORT=(\d+)/m)?.[1] ?? '4000';
const env = { ...process.env, VITE_API_URL: `http://localhost:${port}/api` };
const options = { stdio: 'inherit', shell: true };

const run = (command, cwd) => {
  if (spawnSync(command, { ...options, cwd, env }).status !== 0) process.exit(1);
};

for (const dir of [backend, frontend]) {
  // A node_modules folder copied from another machine may lack this OS's binaries.
  if (!existsSync(join(dir, 'node_modules', '.package-lock.json'))) run('npm install', dir);
}
if (!existsSync(join(backend, 'node_modules', 'better-sqlite3'))) run('npm install', backend);

const mode = process.argv[2];
if (mode === 'build') {
  run('npm run electron:build', frontend);
} else {
  const children = [
    spawn('npm start', { ...options, cwd: backend }),
    spawn(mode === 'electron' ? 'npm run electron:dev' : 'npm run dev', { ...options, cwd: frontend, env }),
  ];
  for (const child of children) {
    child.on('exit', (code) => {
      for (const other of children) other.kill();
      process.exit(code ?? 0);
    });
  }
}
