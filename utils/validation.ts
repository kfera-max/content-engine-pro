import { z } from 'zod';

// Email validation schema
export const emailSchema = z.string()
  .email('올바른 이메일 주소를 입력해주세요')
  .min(1, '이메일을 입력해주세요');

// Password validation schema
export const passwordSchema = z.string()
  .min(8, '비밀번호는 최소 8자 이상이어야 합니다')
  .regex(/[A-Z]/, '대문자를 하나 이상 포함해야 합니다')
  .regex(/[a-z]/, '소문자를 하나 이상 포함해야 합니다')
  .regex(/[0-9]/, '숫자를 하나 이상 포함해야 합니다');

// Login form validation schema
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, '비밀번호를 입력해주세요'),
  rememberMe: z.boolean().optional()
});

// Sign up form validation schema
export const signUpSchema = z.object({
  name: z.string()
    .min(2, '이름은 최소 2자 이상이어야 합니다')
    .max(50, '이름은 50자를 초과할 수 없습니다'),
  email: emailSchema,
  password: passwordSchema
});

// Content generation form validation
export const contentGenerationSchema = z.object({
  topic: z.string()
    .min(3, '주제는 최소 3자 이상이어야 합니다')
    .max(200, '주제는 200자를 초과할 수 없습니다'),
  tone: z.enum(['professional', 'casual', 'enthusiastic', 'educational', 'persuasive']),
  targetAudience: z.string().max(100, '타겟 고객은 100자를 초과할 수 없습니다').optional(),
  seoKeywords: z.string().max(200, 'SEO 키워드는 200자를 초과할 수 없습니다').optional()
});

// Platform account validation
export const platformAccountSchema = z.object({
  platform: z.enum(['wordpress', 'instagram', 'youtube']),
  accountName: z.string().min(1, '계정 이름을 입력해주세요'),
  siteUrl: z.string().url('올바른 URL을 입력해주세요').optional(),
  username: z.string().min(1, '사용자명을 입력해주세요'),
  appPassword: z.string().min(1, '앱 비밀번호를 입력해주세요')
});

// API key validation
export const apiKeySchema = z.string()
  .regex(/^[A-Za-z0-9_-]+$/, '유효하지 않은 API 키 형식입니다')
  .min(20, 'API 키가 너무 짧습니다');

// URL validation
export const urlSchema = z.string()
  .url('올바른 URL 형식이 아닙니다')
  .regex(/^https?:\/\//, 'HTTP 또는 HTTPS로 시작해야 합니다');

// Helper function to validate data
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): { success: true, data: T } | { success: false, errors: string[] } {
  try {
    const validatedData = schema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.errors.map(err => err.message);
      return { success: false, errors };
    }
    return { success: false, errors: ['알 수 없는 오류가 발생했습니다'] };
  }
}

// Safe parsing helper (doesn't throw)
export function safeValidate<T>(schema: z.ZodSchema<T>, data: unknown) {
  return schema.safeParse(data);
}