// Zod schemas for type-safe contracts
import { z } from 'zod';

// User schema
export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().optional(),
  tier: z.enum(['free', 'pro', 'enterprise']),
  createdAt: z.date(),
  updatedAt: z.date()
});

// Module configuration schema
export const ModuleConfigSchema = z.object({
  name: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  enabled: z.boolean(),
  dependencies: z.array(z.string()).optional(),
  permissions: z.array(z.string()).optional(),
  config: z.record(z.any()).optional()
});

// API Response schema
export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.any().optional()
  }).optional(),
  timestamp: z.string().datetime()
});

// UI Component Props schemas
export const ButtonPropsSchema = z.object({
  variant: z.enum(['primary', 'secondary', 'outline']).optional(),
  size: z.enum(['sm', 'md', 'lg']).optional(),
  children: z.any(),
  onClick: z.function().optional(),
  disabled: z.boolean().optional()
});

export const InputPropsSchema = z.object({
  type: z.enum(['text', 'email', 'password', 'number']).optional(),
  placeholder: z.string().optional(),
  value: z.string().optional(),
  onChange: z.function().optional(),
  disabled: z.boolean().optional(),
  error: z.string().optional()
});

// Module-specific contracts
export const ContentEnginePropsSchema = z.object({
  user: UserSchema,
  apiKey: z.string().min(1),
  onContentGenerated: z.function()
    .args(z.object({
      content: z.string(),
      metadata: z.record(z.any())
    }))
    .returns(z.promise(z.void())),
  config: ModuleConfigSchema
});

// Type exports
export type User = z.infer<typeof UserSchema>;
export type ModuleConfig = z.infer<typeof ModuleConfigSchema>;
export type ApiResponse = z.infer<typeof ApiResponseSchema>;
export type ButtonProps = z.infer<typeof ButtonPropsSchema>;
export type InputProps = z.infer<typeof InputPropsSchema>;
export type ContentEngineProps = z.infer<typeof ContentEnginePropsSchema>;