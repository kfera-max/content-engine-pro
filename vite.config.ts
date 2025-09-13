import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      plugins: [react()],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      server: {
        port: 3200,
        host: '0.0.0.0',
        hmr: {
          overlay: false
        }
      },
      optimizeDeps: {
        include: [
          'xlsx',
          'mammoth',
          'pdfjs-dist',
          'react',
          'react-dom',
          'react-dom/client',
          'react/jsx-runtime',
          'react/jsx-dev-runtime'
        ],
        esbuildOptions: {
          target: 'es2020'
        }
      },
      esbuild: {
        jsx: 'automatic',
        jsxDev: mode !== 'production',
        jsxImportSource: 'react',
      },
      build: {
        target: 'es2020',
        rollupOptions: {
          output: {
            manualChunks: {
              'react-vendor': ['react', 'react-dom', 'react-dom/client'],
              'pdf-vendor': ['pdfjs-dist'],
              'office-vendor': ['xlsx', 'mammoth']
            }
          }
        }
      }
    };
});
