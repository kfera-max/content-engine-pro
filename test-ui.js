import puppeteer from 'puppeteer';

async function testUI(port) {
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1200, height: 800 });
    
    console.log(`\n=== Testing Port ${port} ===`);
    
    await page.goto(`http://192.168.0.202:${port}`, { 
      waitUntil: 'networkidle2',
      timeout: 10000 
    });
    
    // Wait for app to load
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Check if login form exists (successful load)
    const hasLoginForm = await page.$eval('body', el => 
      el.textContent.includes('Content Engine Pro') || 
      el.textContent.includes('Sign in') ||
      el.innerHTML.includes('input[type="email"]') ||
      el.innerHTML.includes('input[type="password"]')
    ).catch(() => false);
    
    // Check for infinite spinner (failed load)
    const hasSpinner = await page.$('.animate-spin').then(el => !!el).catch(() => false);
    
    // Get page content summary
    const title = await page.title();
    const bodyText = await page.$eval('body', el => el.textContent.substring(0, 200));
    
    console.log(`Title: ${title}`);
    console.log(`Has Login Form: ${hasLoginForm}`);
    console.log(`Has Spinner: ${hasSpinner}`);
    console.log(`Content Preview: ${bodyText.replace(/\s+/g, ' ').trim()}`);
    
    if (hasLoginForm && !hasSpinner) {
      console.log(`✅ Port ${port}: SUCCESS - Login UI loaded`);
    } else if (hasSpinner) {
      console.log(`❌ Port ${port}: FAILED - Infinite spinner detected`);
    } else {
      console.log(`⚠️ Port ${port}: UNKNOWN - No clear success/failure indicators`);
    }
    
    return { port, hasLoginForm, hasSpinner, title };
    
  } catch (error) {
    console.log(`❌ Port ${port}: ERROR - ${error.message}`);
    return { port, error: error.message };
  } finally {
    await browser.close();
  }
}

async function main() {
  console.log('🧪 Testing StrictMode Fix - UI Loading Status');
  
  const ports = [3200, 3300]; // Test development and production
  const results = [];
  
  for (const port of ports) {
    const result = await testUI(port);
    results.push(result);
  }
  
  console.log('\n📊 Summary:');
  results.forEach(result => {
    if (result.error) {
      console.log(`Port ${result.port}: ERROR`);
    } else if (result.hasLoginForm && !result.hasSpinner) {
      console.log(`Port ${result.port}: ✅ WORKING`);
    } else {
      console.log(`Port ${result.port}: ❌ BROKEN`);
    }
  });
}

main().catch(console.error);