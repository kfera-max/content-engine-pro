#!/usr/bin/env node

const colorMapping = {
  // Direct colors to tokens
  '#3b82f6': 'var(--color-primary)',
  '#8b5cf6': 'var(--color-secondary)',
  '#10b981': 'var(--color-success)',
  '#ef4444': 'var(--color-error)',
  '#f59e0b': 'var(--color-warning)',

  // Named colors
  'blue': 'var(--color-primary)',
  'purple': 'var(--color-secondary)',
  'green': 'var(--color-success)',
  'red': 'var(--color-error)',
  'yellow': 'var(--color-warning)',
};

function convertColorsToTokens(code) {
  let transformed = code;

  Object.entries(colorMapping).forEach(([color, token]) => {
    // CSS/style 속성에서 색상 변환
    const patterns = [
      new RegExp(`color:\\s*["']${color}["']`, 'g'),
      new RegExp(`backgroundColor:\\s*["']${color}["']`, 'g'),
      new RegExp(`borderColor:\\s*["']${color}["']`, 'g'),
    ];

    patterns.forEach(pattern => {
      transformed = transformed.replace(pattern, (match) => {
        const prop = match.split(':')[0];
        return `${prop}: "${token}"`;
      });
    });
  });

  return transformed;
}

module.exports = { convertColorsToTokens };

console.log('🔴 CODEMOD: 색상-토큰 변환기 준비 완료');