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
        headers: {
          'Content-Type': 'text/html; charset=utf-8'
        },
        port: 3000,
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
              'utils': ['zod', 'dompurify'],
              'supabase': ['@supabase/supabase-js']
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
