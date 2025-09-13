#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Tailwind CSS v3 compliance...\n');

let hasErrors = false;

// Check package.json for correct Tailwind version
function checkPackageJson() {
  console.log('📦 Checking package.json...');
  const packagePath = path.join(process.cwd(), 'package.json');
  
  if (!fs.existsSync(packagePath)) {
    console.error('❌ package.json not found');
    return false;
  }
  
  const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  const tailwindVersion = pkg.devDependencies?.tailwindcss || pkg.dependencies?.tailwindcss;
  
  if (!tailwindVersion) {
    console.error('❌ Tailwind CSS not found in dependencies');
    return false;
  }
  
  // Check if it's v3
  if (tailwindVersion.includes('^3.') || tailwindVersion.includes('~3.')) {
    console.log(`✅ Tailwind CSS v3 found: ${tailwindVersion}`);
    return true;
  } else if (tailwindVersion.includes('^4.') || tailwindVersion.includes('~4.')) {
    console.error(`❌ Tailwind CSS v4 detected: ${tailwindVersion}`);
    console.error('   MUST use v3 only!');
    return false;
  }
  
  console.log(`⚠️ Tailwind CSS version unclear: ${tailwindVersion}`);
  return true;
}

// Main validation
console.log('🚀 Starting Tailwind v3 validation...\n');

const packageValid = checkPackageJson();

console.log('\n' + '='.repeat(50));
if (!packageValid) {
  console.error('\n❌ VALIDATION FAILED!');
  process.exit(1);
} else {
  console.log('\n✅ VALIDATION PASSED!');
  process.exit(0);
}
