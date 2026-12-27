// The frontend's real-backend login (authService.ts) returns the token but never
// saves it, so the app stays on the login page. This wraps the frontend's own Vite
// config and adds a small script that saves it, without editing any frontend file.
// Delete this folder if authService.login is ever fixed to store the token itself.
import { fileURLToPath } from 'node:url';
import base from '../frontend/vite.config.ts';

const saveLogin = `
const originalFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const response = await originalFetch(input, init);
  if (response.ok && String(input?.url ?? input).endsWith('/auth/login')) {
    const { token, user } = await response.clone().json();
    localStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(user));
  }
  return response;
};`;

export default {
  ...base,
  root: fileURLToPath(new URL('../frontend', import.meta.url)),
  plugins: [
    ...base.plugins,
    {
      name: 'hemocare-save-login',
      transformIndexHtml: () => [{ tag: 'script', children: saveLogin, injectTo: 'head-prepend' }],
    },
  ],
};
