const { z } = require('zod');
const schemas = require('./src/index.ts');

console.log('🟡 CONTRACT: 스키마 검증 시작...');

// 테스트 데이터
const testUser = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  email: 'test@example.com',
  name: 'Test User',
  tier: 'pro',
  createdAt: new Date(),
  updatedAt: new Date()
};

try {
  schemas.UserSchema.parse(testUser);
  console.log('✅ UserSchema 검증 통과');
} catch (error) {
  console.error('❌ UserSchema 검증 실패:', error);
}

console.log('🟡 CONTRACT: 검증 완료');