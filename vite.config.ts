import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { handleMockApiRequest, isBackendReachable } from './src/mocks/devMockHandler';

function smartApiFallbackPlugin(): Plugin {
  const attachMiddleware = (
    middlewares: {
      use: (
        fn: (
          req: import('node:http').IncomingMessage,
          res: import('node:http').ServerResponse,
          next: () => void,
        ) => void,
      ) => void;
    },
  ) => {
    middlewares.use((req, res, next) => {
      if (!req.url || !req.url.startsWith('/api')) {
        next();
        return;
      }
      void (async () => {
        const backendUp = await isBackendReachable('127.0.0.1', 1212);
        if (backendUp) {
          next();
          return;
        }
        await handleMockApiRequest(req, res);
      })();
    });
  };

  return {
    name: 'golden-snack-smart-api-fallback',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      smartApiFallbackPlugin(),
      vue(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:1212',
          changeOrigin: true,
        },
        '/uploads': {
          target: 'http://127.0.0.1:1212',
          changeOrigin: true,
        },
      },
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
