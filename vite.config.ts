import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      server: {
        fs: {
          strict: false
        },
        // headers 설정 제거 - Vite가 자동으로 올바른 MIME type 설정
        host: true
      },
      build: {
        outDir: 'dist',
        sourcemap: mode === 'development',
        minify: mode === 'production' ? 'terser' : false,
        terserOptions: {
          compress: {
            drop_console: false,
            drop_debugger: true
          },
          mangle: {
            // Supabase 메소드 이름 보존
            reserved: ['from', 'select', 'eq', 'or', 'insert', 'update', 'delete', 'single', 'order'],
            keep_fnames: true
          }
        },
        rollupOptions: {
          output: {
            manualChunks: {
              'react-vendor': ['react', 'react-dom'],
              'utils': ['zod', 'dompurify']
            }
          }
        },
        chunkSizeWarningLimit: 1000,
        reportCompressedSize: false
      },
      optimizeDeps: {
        include: ['react', 'react-dom']
      }
    };
});
