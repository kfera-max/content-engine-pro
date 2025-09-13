// package.json에 검증 스크립트 추가
const scripts = {
  "verify:tailwind": "node scripts/validation/verify-tailwind-v3.js",
  "validate:contracts": "node packages/contracts/validate.js",
  "check:ui-kit": "node scripts/validation/check-ui-kit.js",
  "test:codemods": "node packages/codemods/test.js",
  "validate:architecture": "npm run verify:tailwind && npm run validate:contracts",
  "migrate:module": "./scripts/migration/migrate-module.sh"
};

console.log("🔵 INFRA: npm scripts 준비 완료");
console.log("다음 스크립트들을 package.json에 추가하세요:");
console.log(JSON.stringify(scripts, null, 2));