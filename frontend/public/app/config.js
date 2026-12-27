// Astro runtime config. The NVIDIA key NEVER lives here — only in the Worker secret.
window.ASTRO_CONFIG = {
  apiBase: 'https://astro-api.kodo-senpai.workers.dev',
  clientGuard: 'astro-pwa-v1',
  version: '1.0.0'
};
