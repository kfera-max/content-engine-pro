# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Content Engine Pro is a comprehensive content management and AI-powered business consulting platform with a planned transition to a modular, contract-based architecture. Currently built with React, TypeScript, and Vite, it's evolving toward a plugin-based SaaS platform with standardized interfaces between AI-generated modules and production code.

## Development Commands

```bash
# Development
npm run dev           # Start Vite dev server (port 3200)
npm run dev:server    # Start Express server with nodemon
npm run dev:all       # Run both Vite and Express concurrently

# Build & Production
npm run build         # Build for production
npm run preview       # Preview production build
npm run start         # Start production server (PORT=3000)
npm run start:prod    # Start with NODE_ENV=production
npm run build:prod    # Build and start production

# Architecture Setup (Planned)
npm run setup:contracts    # Initialize contracts and adapters structure
npm run setup:sandbox      # Create AI modules sandbox
npm run verify:tailwind    # Ensure Tailwind v3 (no v4 patterns)
npm run codemod:clean      # Clean AI-generated code for production
```

## Current Architecture

### Core Structure
```
/App.tsx                  # Root with context providers
/AppContent.tsx           # Main layout and routing
/modules/                 # Feature modules
  /ContentEngine/         # Content generation
  /AiConsultant/          # Business consultation with file processing
  /YoutubeAnalyzer/       # YouTube analysis
  /ViralShortsGenerator/  # Viral content creation
/services/gemini/         # Modular Gemini API services
  /core.ts                # Shared client and utilities
  /contentEngine.ts       # Content services
  /aiConsultant.ts        # Consultation services
/contexts/                # React contexts (Auth, Theme, Settings)
/server.js                # Express server with compression
```

## Planned Architecture Transformation

### Target Structure
```
/apps/web                 # Production frontend
/packages/
  /contracts              # API/Props specifications (Zod schemas)
  /ui-kit                 # Standardized components
  /adapters               # Sandbox→Production transformers
  /ai-modules-sandbox     # AI Studio outputs (isolated)
  /codemods               # Automated code transformations
```

### Integration Pipeline
1. **AI Studio** → Generate modules freely
2. **Sandbox** → Store in `/ai-modules-sandbox`
3. **Contracts** → Validate against Zod schemas
4. **Adapters** → Transform to production format
5. **UI-Kit** → Apply standard components
6. **Codemods** → Clean styles and patterns
7. **Production** → Integrate into `/apps/web`

## Critical Constraints

### Tailwind CSS Version Lock
**MANDATORY**: Use Tailwind CSS v3 only. Never use v4 syntax.

```json
// package.json enforcement
"devDependencies": {
  "tailwindcss": "^3.4.17",  // NEVER change to v4
  "postcss": "^8.5.6",
  "autoprefixer": "^10.4.21"
}
```

**Forbidden Patterns** (will fail CI):
- `@theme` directive
- `@tailwindcss/postcss` package
- CSS custom properties in Tailwind config

**Verification**: Run `npm run verify:tailwind` before commits

### Module Integration Rules
1. **Never directly import from sandbox** - Always use adapters
2. **All props must have contracts** - Define in `/packages/contracts`
3. **UI components must use ui-kit** - Map AI components to standard ones
4. **Run codemods before integration** - Clean inline styles and patterns

## Environment Variables

```env
# Required
VITE_GEMINI_API_KEY=your_key_here

# Ports (System Reserved - DO NOT CHANGE)
VITE_DEV_PORT=3200
VITE_API_PORT=3201

# Environment
NODE_ENV=development
```

## Service Layer Architecture

### Gemini API Services
Modularized in `/services/gemini/`:
- `core.ts` - Shared client, error handling, rate limiting
- Domain-specific services extend core functionality
- Each module has dedicated service file

### File Processing Support
AI Consultant accepts:
- Word (.docx) - via mammoth
- PDF - via pdfjs-dist  
- Excel (.xlsx) - via xlsx

## Design System Standards

### Design Tokens (CSS Variables)
All colors, spacing, and typography use CSS variables:
```css
--color-primary, --color-secondary
--spacing-sm, --spacing-md, --spacing-lg
--radius-sm, --radius-md, --radius-lg
--font-body, --font-heading
```

### Component Mapping
AI-generated components must map to ui-kit equivalents:
- `Button` → `UiButton`
- `Input` → `UiInput`
- `Card` → `UiCard`
- Custom styles → Design tokens

## Codemod Automation

### Available Transformations
```bash
npm run codemod:styles      # Inline styles → Tailwind v3
npm run codemod:colors       # Hard-coded colors → tokens
npm run codemod:components   # AI components → ui-kit
npm run codemod:v4-strip     # Remove Tailwind v4 patterns
```

### Pre-Integration Checklist
1. Place AI module in `/ai-modules-sandbox`
2. Run `npm run codemod:clean`
3. Verify contracts with `npm run verify:contracts`
4. Create adapter in `/packages/adapters`
5. Test with `npm run test:integration`

## Quality Gates

### 8-Step Validation Process
1. **Syntax** - TypeScript/ESLint checks
2. **Types** - Type compatibility verification
3. **Lint** - Code quality standards
4. **Security** - Vulnerability scanning
5. **Tests** - Unit/integration coverage
6. **Performance** - Load time and bundle size
7. **Documentation** - Contract compliance
8. **Integration** - E2E validation

### Contract Testing
All module interfaces must pass contract validation:
```typescript
// Example contract
export const ModulePropsSchema = z.object({
  data: z.array(DataItemSchema),
  onUpdate: z.function().args(z.string()).returns(z.promise(z.void()))
});
```

## Module Development Workflow

### For AI Studio Modules
1. Generate in AI Studio with freedom
2. Save to `/ai-modules-sandbox/{module-name}/`
3. Run `npm run analyze:module {module-name}`
4. Generate adapter based on analysis
5. Apply codemods for cleanup
6. Integrate via adapter pattern

### For Direct Development
1. Define contracts first
2. Implement against contracts
3. Use ui-kit components only
4. Follow design token system
5. Add to module registry

## Deployment Pipeline

```yaml
Development:
  - AI Studio → Sandbox
  - Local testing with adapters
  
Staging:
  - GitHub push to feature branch
  - Vercel preview deployment
  - Contract validation in CI
  
Production:
  - Merge to main
  - Automated codemod execution
  - Vercel production deployment
  - Rollback available via Vercel
```

## Security & Performance

### API Key Management
- Never commit API keys
- Use environment variables
- Implement rate limiting in services

### Bundle Optimization
- Lazy load modules
- Code split by route
- Optimize dependencies in vite.config.ts

### Tailwind Optimization
- Purge unused styles in production
- Use JIT mode for development
- Never exceed v3 feature set

## Troubleshooting

### Common Issues

**Module Integration Fails**
- Check contract compliance
- Verify adapter mapping
- Run codemods first

**Tailwind v4 Detection**
- Run `npm run verify:tailwind`
- Check for @theme usage
- Ensure postcss config is v3

**Design Inconsistency**
- Verify ui-kit usage
- Check token mapping
- Run visual regression tests

**AI Module Breaks Production**
- Module must be in sandbox only
- Adapter required for integration
- Contracts must be defined

## CI/CD Checks

Automated checks on every commit:
1. Tailwind v3 verification
2. Contract validation
3. Codemod execution logs
4. Bundle size limits
5. Type checking
6. Security scanning