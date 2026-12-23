import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load server-side secrets from local .env (never bundled into client code)
  const env = loadEnv(mode, process.cwd(), '');

  const speedTarget = (
    env.SPEED_API_BASE_URL ||
    'https://speedapi-budgetgensys-grgacxg8grhvh2cs.uaenorth-01.azurewebsites.net/api/'
  ).replace(/\/api\/?$/i, '');
  const speedCode = (env.SPEED_API_CODE || '').trim().replace(/^\?code=/i, '');
  const speedApiKey = (env.SPEED_API_KEY || '').trim();

  const cxpulseTarget = (env.CXPULSE_API_BASE_URL || 'https://cxpulse.agmcgroup.ae').replace(/\/+$/, '');
  const cxpulseHost = new URL(cxpulseTarget).host;
  const cxpulseApiKey = (env.CXPULSE_API_KEY || '').trim();

  const funnelflowTarget = (env.FUNNELFLOW_API_BASE_URL || 'https://funnelflow.agmcgroup.ae').replace(/\/+$/, '');
  const funnelflowHost = new URL(funnelflowTarget).host;
  const funnelflowApiKey = (env.FUNNELFLOW_API_KEY || '').trim();

  return {
    plugins: [react()],
    resolve: {
      preserveSymlinks: true,
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
      open: false,
      proxy: {
        '/speed-api': {
          target: speedTarget,
          changeOrigin: true,
          secure: true,
          rewrite: (p) => {
            const rewritten = p.replace(/^\/speed-api/, '/api');
            if (!speedCode) return rewritten;
            const sep = rewritten.includes('?') ? '&' : '?';
            return `${rewritten}${sep}code=${encodeURIComponent(speedCode)}`;
          },
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (speedApiKey) {
                proxyReq.setHeader('ApiKey', speedApiKey);
              }
            });
          },
        },
        '/cxpulse-api': {
          target: cxpulseTarget,
          changeOrigin: true,
          secure: true,
          rewrite: (p) => p.replace(/^\/cxpulse-api/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.removeHeader('origin');
              proxyReq.removeHeader('referer');
              proxyReq.setHeader('Host', cxpulseHost);
              proxyReq.setHeader('User-Agent', 'PostmanRuntime/7.39.0');
              if (cxpulseApiKey) {
                proxyReq.setHeader('X-API-Key', cxpulseApiKey);
              }
            });
          },
        },
        '/funnelflow-api': {
          target: funnelflowTarget,
          changeOrigin: true,
          secure: true,
          rewrite: (p) => p.replace(/^\/funnelflow-api/, ''),
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.removeHeader('origin');
              proxyReq.removeHeader('referer');
              proxyReq.setHeader('Host', funnelflowHost);
              proxyReq.setHeader('User-Agent', 'PostmanRuntime/7.39.0');
              if (funnelflowApiKey) {
                proxyReq.setHeader('X-API-Key', funnelflowApiKey);
              }
            });
          },
        },
      },
    },
  };
});
