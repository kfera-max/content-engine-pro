#!/usr/bin/env node

// 인라인 스타일을 Tailwind 클래스로 변환
const styleToTailwind = {
  // Colors
  'backgroundColor: "#3b82f6"': 'bg-blue-500',
  'backgroundColor: "blue"': 'bg-blue-500',
  'color: "white"': 'text-white',
  'color: "#fff"': 'text-white',

  // Spacing
  'padding: "10px"': 'p-2.5',
  'padding: "20px"': 'p-5',
  'margin: "10px"': 'm-2.5',
  'margin: "20px"': 'm-5',

  // Display
  'display: "flex"': 'flex',
  'display: "grid"': 'grid',
  'display: "none"': 'hidden',

  // Layout
  'justifyContent: "center"': 'justify-center',
  'alignItems: "center"': 'items-center',
  'flexDirection: "column"': 'flex-col',
};

function transformInlineStyles(code) {
  let transformed = code;

  // style prop을 className으로 변환
  const styleRegex = /style={{([^}]+)}}/g;

  transformed = transformed.replace(styleRegex, (match, styles) => {
    let classes = [];

    Object.entries(styleToTailwind).forEach(([style, twClass]) => {
      if (styles.includes(style.split(':')[0])) {
        classes.push(twClass);
      }
    });

    return classes.length > 0
      ? `className="${classes.join(' ')}"`
      : match;
  });

  return transformed;
}

module.exports = { transformInlineStyles };

console.log('🔴 CODEMOD: 인라인 스타일 변환기 준비 완료');