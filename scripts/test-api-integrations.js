#!/usr/bin/env node
/**
 * Integration Test Script
 * Tests all external API integrations and internal services
 */

const { apiValidatorService } = require('../services/external/apiValidator');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = '') {
  console.log(color + message + colors.reset);
}

function logSuccess(message) {
  log(`✅ ${message}`, colors.green);
}

function logError(message) {
  log(`❌ ${message}`, colors.red);
}

function logWarning(message) {
  log(`⚠️  ${message}`, colors.yellow);
}

function logInfo(message) {
  log(`ℹ️  ${message}`, colors.blue);
}

async function testExternalAPIs() {
  log('\n📡 Testing External API Integrations...', colors.cyan);

  try {
    const results = await apiValidatorService.validateAllAPIs();

    results.forEach(result => {
      if (result.isValid) {
        logSuccess(`${result.service} API - Connected and authenticated`);
      } else if (result.hasCredentials) {
        logError(`${result.service} API - Invalid credentials: ${result.error}`);
      } else {
        logWarning(`${result.service} API - No credentials configured: ${result.error}`);
      }
    });

    const validAPIs = results.filter(r => r.isValid).length;
    const totalAPIs = results.length;

    log(`\n📊 API Integration Summary: ${validAPIs}/${totalAPIs} working`, colors.cyan);

    return validAPIs > 0; // At least one API should work
  } catch (error) {
    logError(`Failed to test external APIs: ${error.message}`);
    return false;
  }
}

async function testDatabaseConnection() {
  log('\n🗄️  Testing Database Connection...', colors.cyan);

  try {
    // Test Supabase connection
    const { createClient } = require('@supabase/supabase-js');

    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      logWarning('Supabase credentials not found in environment variables');
      return false;
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Test basic query
    const { data, error } = await supabase
      .from('content')
      .select('count')
      .limit(1);

    if (error && error.code !== 'PGRST116') { // PGRST116 = table doesn't exist, which is ok
      throw error;
    }

    logSuccess('Database connection successful');
    return true;
  } catch (error) {
    logError(`Database connection failed: ${error.message}`);
    return false;
  }
}

async function testEnvironmentVariables() {
  log('\n🔧 Testing Environment Variables...', colors.cyan);

  const requiredVars = [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_ANON_KEY',
    'VITE_GEMINI_API_KEY'
  ];

  const optionalVars = [
    'VITE_YOUTUBE_API_KEY',
    'VITE_TWITTER_BEARER_TOKEN',
    'VITE_INSTAGRAM_ACCESS_TOKEN',
    'VITE_LINKEDIN_ACCESS_TOKEN',
    'VITE_WORDPRESS_URL',
    'VITE_GA_MEASUREMENT_ID',
    'CLOUDFLARE_API_TOKEN'
  ];

  let missingRequired = [];
  let missingOptional = [];

  // Check required variables
  requiredVars.forEach(varName => {
    if (!process.env[varName]) {
      missingRequired.push(varName);
    } else {
      logSuccess(`${varName} - Set`);
    }
  });

  // Check optional variables
  optionalVars.forEach(varName => {
    if (!process.env[varName]) {
      missingOptional.push(varName);
    } else {
      logSuccess(`${varName} - Set`);
    }
  });

  if (missingRequired.length > 0) {
    logError(`Missing required environment variables: ${missingRequired.join(', ')}`);
  }

  if (missingOptional.length > 0) {
    logWarning(`Missing optional environment variables: ${missingOptional.join(', ')}`);
  }

  return missingRequired.length === 0;
}

async function testBuildProcess() {
  log('\n🏗️  Testing Build Process...', colors.cyan);

  try {
    const { execSync } = require('child_process');

    logInfo('Running build command...');
    execSync('npm run build', {
      stdio: 'pipe',
      cwd: process.cwd()
    });

    // Check if dist directory exists
    const fs = require('fs');
    const path = require('path');

    const distPath = path.join(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      const files = fs.readdirSync(distPath);
      if (files.length > 0) {
        logSuccess(`Build successful - ${files.length} files generated in dist/`);
        return true;
      }
    }

    logError('Build completed but dist directory is empty');
    return false;
  } catch (error) {
    logError(`Build failed: ${error.message}`);
    return false;
  }
}

async function testTypeChecking() {
  log('\n📝 Testing Type Checking...', colors.cyan);

  try {
    const { execSync } = require('child_process');

    logInfo('Running TypeScript type check...');
    execSync('npm run type-check', {
      stdio: 'pipe',
      cwd: process.cwd()
    });

    logSuccess('Type checking passed');
    return true;
  } catch (error) {
    logWarning(`Type checking issues found: ${error.message}`);
    return false; // Don't fail the build for type issues in development
  }
}

async function testFileStructure() {
  log('\n📁 Testing File Structure...', colors.cyan);

  const fs = require('fs');
  const path = require('path');

  const requiredFiles = [
    'index.html',
    'package.json',
    'vite.config.ts',
    'tsconfig.json',
    '.env.example',
    'services/supabase/client.ts',
    'services/external/index.ts'
  ];

  const requiredDirs = [
    'src',
    'modules',
    'services',
    'contexts',
    'components'
  ];

  let allGood = true;

  // Check required files
  requiredFiles.forEach(filePath => {
    const fullPath = path.join(process.cwd(), filePath);
    if (fs.existsSync(fullPath)) {
      logSuccess(`File exists: ${filePath}`);
    } else {
      logError(`Missing file: ${filePath}`);
      allGood = false;
    }
  });

  // Check required directories
  requiredDirs.forEach(dirPath => {
    const fullPath = path.join(process.cwd(), dirPath);
    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
      logSuccess(`Directory exists: ${dirPath}`);
    } else {
      logError(`Missing directory: ${dirPath}`);
      allGood = false;
    }
  });

  return allGood;
}

async function generateTestReport(results) {
  log('\n📊 Test Results Summary', colors.cyan);
  log('='.repeat(50), colors.cyan);

  const passed = results.filter(r => r.passed).length;
  const total = results.length;

  results.forEach(result => {
    const status = result.passed ? '✅ PASS' : '❌ FAIL';
    log(`${status} ${result.name}`, result.passed ? colors.green : colors.red);
    if (result.details) {
      log(`    ${result.details}`, colors.reset);
    }
  });

  log('='.repeat(50), colors.cyan);
  log(`Overall: ${passed}/${total} tests passed`, passed === total ? colors.green : colors.yellow);

  // Generate JSON report
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      total,
      passed,
      failed: total - passed,
      success_rate: (passed / total * 100).toFixed(1) + '%'
    },
    tests: results
  };

  const fs = require('fs');
  fs.writeFileSync('test-report.json', JSON.stringify(report, null, 2));
  logInfo('Detailed report saved to test-report.json');

  return passed === total;
}

async function main() {
  log('🚀 Content Engine Pro - Integration Test Suite', colors.bright + colors.cyan);
  log('='.repeat(60), colors.cyan);

  // Load environment variables
  require('dotenv').config();

  const tests = [
    {
      name: 'Environment Variables',
      test: testEnvironmentVariables
    },
    {
      name: 'File Structure',
      test: testFileStructure
    },
    {
      name: 'Database Connection',
      test: testDatabaseConnection
    },
    {
      name: 'External APIs',
      test: testExternalAPIs
    },
    {
      name: 'TypeScript Check',
      test: testTypeChecking
    },
    {
      name: 'Build Process',
      test: testBuildProcess
    }
  ];

  const results = [];

  for (const test of tests) {
    try {
      const passed = await test.test();
      results.push({
        name: test.name,
        passed,
        details: passed ? 'All checks passed' : 'Some checks failed'
      });
    } catch (error) {
      results.push({
        name: test.name,
        passed: false,
        details: error.message
      });
    }
  }

  const allPassed = await generateTestReport(results);

  if (allPassed) {
    log('\n🎉 All tests passed! Ready for deployment.', colors.green + colors.bright);
    process.exit(0);
  } else {
    log('\n⚠️  Some tests failed. Please check the issues above.', colors.yellow + colors.bright);
    process.exit(1);
  }
}

// Run the tests
if (require.main === module) {
  main().catch(error => {
    logError(`Test suite failed: ${error.message}`);
    console.error(error.stack);
    process.exit(1);
  });
}

module.exports = {
  testExternalAPIs,
  testDatabaseConnection,
  testEnvironmentVariables,
  testBuildProcess,
  testTypeChecking,
  testFileStructure
};