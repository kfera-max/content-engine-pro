import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { mimeTypePlugin } from './vite.config.plugin';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      plugins: [
        mimeTypePlugin()
      ],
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
        host: true,
        // MIME type 수정을 위한 미들웨어
        middlewareMode: false,
        // CORS 헤더 추가
        cors: true,
        // HMR 설정
        hmr: {
          overlay: true
        }
      },
      build: {
        outDir: 'dist',
        sourcemap: mode === 'development',
        minify: mode === 'production' ? 'terser' : false,
        terserOptions: {
          compress: {
            drop_console: mode === 'production',
            drop_debugger: true,
            pure_funcs: mode === 'production' ? ['console.log', 'console.debug'] : [],
            passes: 2
          },
          mangle: {
            // Supabase 메소드 이름 보존
            reserved: ['from', 'select', 'eq', 'or', 'insert', 'update', 'delete', 'single', 'order'],
            keep_fnames: false,
            properties: {
              regex: /^_/
            }
          },
          format: {
            comments: false
          }
        },
        rollupOptions: {
          output: {
            manualChunks: (id) => {
              // 더 효율적인 청크 분할 전략
              if (id.includes('node_modules')) {
                // React 관련 라이브러리
                if (id.includes('react')) {
                  return 'react-vendor';
                }
                // PDF 라이브러리
                if (id.includes('pdfjs-dist') || id.includes('pdf')) {
                  return 'pdf-libs';
                }
                // Excel 라이브러리
                if (id.includes('xlsx')) {
                  return 'excel-libs';
                }
                // Google AI 라이브러리
                if (id.includes('@google')) {
                  return 'google-libs';
                }
                // 유틸리티 라이브러리
                if (id.includes('zod') || id.includes('dompurify')) {
                  return 'utils';
                }
                // 기타 vendor 라이브러리
                return 'vendor';
              }
              // 모듈별 분할
              if (id.includes('/modules/')) {
                const module = id.split('/modules/')[1].split('/')[0];
                if (module) {
                  return `module-${module.toLowerCase()}`;
                }
              }
            },
            // 청크 파일명 최적화
            chunkFileNames: (chunkInfo) => {
              const facadeModuleId = chunkInfo.facadeModuleId ? chunkInfo.facadeModuleId.split('/').pop() : 'chunk';
              return `assets/[name]-[hash].js`;
            },
            // 엔트리 파일명 최적화
            entryFileNames: 'assets/[name]-[hash].js',
            // 에셋 파일명 최적화
            assetFileNames: 'assets/[name]-[hash].[ext]'
          },
          // 트리쉐이킹 강화
          treeshake: {
            moduleSideEffects: false,
            propertyReadSideEffects: false,
            tryCatchDeoptimization: false
          }
        },
        // 청크 크기 경고 임계값 조정
        chunkSizeWarningLimit: 500,
        // 압축 크기 리포트 활성화
        reportCompressedSize: true,
        // CSS 코드 분할
        cssCodeSplit: true,
        // 어셋 인라인 임계값 (4kb)
        assetsInlineLimit: 4096,
        // 타겟 브라우저 설정
        target: 'es2020',
        // 모듈 프리로드 설정
        modulePreload: {
          polyfill: false
        }
      },
      optimizeDeps: {
        include: [
          'react',
          'react-dom',
          '@google/genai',
          'dompurify',
          'zod'
        ],
        exclude: [
          'pdfjs-dist',
          'xlsx'
        ],
        // 사전 번들링 강제 실행
        force: mode === 'production'
      }
    };
});
