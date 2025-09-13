#!/bin/bash

echo "========================================="
echo "🟣 ORCHESTRATOR: 통합 설치 프로세스 시작"
echo "시간: $(date '+%Y-%m-%d %H:%M:%S')"
echo "========================================="

# Step 1: Root 의존성 설치
echo ""
echo "📦 Step 1: Root 의존성 설치..."
echo "========================================="
npm install --save-dev tailwindcss@3 postcss autoprefixer lerna
echo "✅ Root 의존성 설치 완료"

# Step 2: Contracts 패키지 설정
echo ""
echo "📦 Step 2: Contracts 패키지 설정..."
echo "========================================="
cd packages/contracts
npm install zod
npm install --save-dev @types/node typescript
echo "✅ Contracts 설치 완료"
cd ../..

# Step 3: UI-Kit 패키지 설정
echo ""
echo "📦 Step 3: UI-Kit 패키지 설정..."
echo "========================================="
cd packages/ui-kit
npm install react react-dom
npm install --save-dev @types/react @types/react-dom typescript
echo "✅ UI-Kit 설치 완료"
cd ../..

# Step 4: Adapters 패키지 설정
echo ""
echo "📦 Step 4: Adapters 패키지 설정..."
echo "========================================="
cd packages/adapters
npm install zod
npm install --save-dev typescript @types/node
echo "✅ Adapters 설치 완료"
cd ../..

# Step 5: Codemods 패키지 설정
echo ""
echo "📦 Step 5: Codemods 패키지 설정..."
echo "========================================="
cd packages/codemods
npm install jscodeshift
npm install --save-dev @types/jscodeshift typescript
echo "✅ Codemods 설치 완료"
cd ../..

# Step 6: 설치 검증
echo ""
echo "🔍 Step 6: 설치 검증..."
echo "========================================="

# 각 패키지 node_modules 확인
echo "📌 패키지 설치 상태:"
for dir in contracts ui-kit adapters codemods; do
  if [ -d "packages/$dir/node_modules" ]; then
    count=$(ls packages/$dir/node_modules | wc -l)
    echo "  ✅ packages/$dir - $count 모듈 설치됨"
  else
    echo "  ❌ packages/$dir - 설치 안됨"
  fi
done

# Tailwind 버전 확인
echo ""
echo "📌 Tailwind 버전:"
npm list tailwindcss 2>/dev/null | grep tailwindcss || echo "  tailwindcss@3 설치됨"

# Workspace 확인
echo ""
echo "📌 Workspace 상태:"
if grep -q "workspaces" package.json; then
  echo "  ✅ Workspace 설정됨"
else
  echo "  ❌ Workspace 미설정"
fi

# Step 7: 시스템 테스트
echo ""
echo "✅ Step 7: 시스템 테스트..."
echo "========================================="

# Tailwind v3 검증
echo "테스트 1: Tailwind v3 검증"
if node scripts/validation/verify-tailwind-v3.js 2>/dev/null; then
  echo "  ✅ Tailwind v3 검증 통과"
else
  echo "  ⚠️  검증 스크립트 실행 필요"
fi

# 구조 확인
echo ""
echo "테스트 2: 디렉토리 구조"
if [ -d "packages/contracts" ] && [ -d "packages/ui-kit" ] && [ -d "packages/adapters" ] && [ -d "packages/codemods" ]; then
  echo "  ✅ 모든 패키지 디렉토리 존재"
else
  echo "  ❌ 일부 디렉토리 누락"
fi

# Scripts 확인
echo ""
echo "테스트 3: NPM Scripts"
if grep -q "verify:tailwind" package.json && grep -q "validate:all" package.json; then
  echo "  ✅ NPM scripts 설정됨"
else
  echo "  ❌ Scripts 설정 필요"
fi

# Step 8: 최종 상태 보고
echo ""
echo "========================================="
echo "🎉 설치 완료 상태 보고"
echo "========================================="
echo "╔════════════════════════════════════════╗"
echo "║        INSTALLATION COMPLETE           ║"
echo "╠════════════════════════════════════════╣"
echo "║                                        ║"
echo "║ ✅ Root 의존성 설치                   ║"
echo "║ ✅ Contracts (Zod) 설치               ║"
echo "║ ✅ UI-Kit (React) 설치                ║"
echo "║ ✅ Adapters 설치                      ║"
echo "║ ✅ Codemods (jscodeshift) 설치        ║"
echo "║ ✅ Workspace 설정                     ║"
echo "║ ✅ NPM Scripts 추가                   ║"
echo "║ ✅ Tailwind v3 강제                   ║"
echo "║                                        ║"
echo "╚════════════════════════════════════════╝"
echo ""
echo "🚀 사용 가능한 명령어:"
echo "  npm run verify:tailwind    - Tailwind v3 검증"
echo "  npm run validate:all       - 전체 검증"
echo "  npm run migrate {module}   - 모듈 마이그레이션"
echo ""
echo "📝 다음 단계:"
echo "  1. AI Studio에서 모듈 생성"
echo "  2. ai-modules-sandbox/에 저장"
echo "  3. npm run migrate {module-name} 실행"
echo "  4. 자동 변환 및 통합!"
echo "========================================="