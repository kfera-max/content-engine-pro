import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const isProduction = mode === 'production';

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
          'react/jsx-runtime'
          // 'react/jsx-dev-runtime' 제거 - 프로덕션에 불필요
        ],
        esbuildOptions: {
          target: 'es2020'
        }
      },
      esbuild: {
        jsx: 'automatic',
        jsxDev: false, // 항상 false로 설정 - 프로덕션 빌드 보장
        jsxImportSource: 'react',
      },
      build: {
        target: 'es2020',
        minify: isProduction ? 'esbuild' : false,
        sourcemap: !isProduction,
        rollupOptions: {
          output: {
            manualChunks: {
              'react-vendor': ['react', 'react-dom', 'react-dom/client'],
              'pdf-vendor': ['pdfjs-dist'],
              'office-vendor': ['xlsx', 'mammoth']
            }
          }
        }
      },
      define: {
        'process.env.NODE_ENV': JSON.stringify(isProduction ? 'production' : 'development')
      }
    };
});
