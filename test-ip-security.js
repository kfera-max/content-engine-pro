// Test script for IP Security implementation
// Run this in the browser console to test IP security

async function testIpSecurity() {
    console.log('=== IP Security Test ===\n');
    
    // Test 1: Check IP detection
    console.log('1. Testing IP Detection:');
    try {
        const response = await fetch('https://api.ipify.org?format=json');
        const data = await response.json();
        console.log(`   Current IP: ${data.ip}`);
    } catch (error) {
        console.log('   Could not detect IP (likely localhost)');
    }
    
    // Test 2: Check allowed IPs configuration
    console.log('\n2. Allowed IP Configuration:');
    console.log('   External: 14.63.67.93');
    console.log('   Internal Ranges:');
    console.log('   - 10.0.0.0 - 10.255.255.255');
    console.log('   - 172.16.0.0 - 172.31.255.255');
    console.log('   - 192.168.0.0 - 192.168.255.255');
    console.log('   - 127.0.0.0 - 127.255.255.255 (localhost)');
    
    // Test 3: Check access logs
    console.log('\n3. Checking IP Access Logs:');
    const logs = localStorage.getItem('cep-ip-access-logs');
    if (logs) {
        const parsedLogs = JSON.parse(logs);
        console.log(`   Found ${parsedLogs.length} access log entries`);
        if (parsedLogs.length > 0) {
            const lastLog = parsedLogs[parsedLogs.length - 1];
            console.log('   Last access:');
            console.log(`   - Email: ${lastLog.email}`);
            console.log(`   - IP: ${lastLog.ip}`);
            console.log(`   - Tier: ${lastLog.userTier}`);
            console.log(`   - Access: ${lastLog.allowed ? 'ALLOWED' : 'DENIED'}`);
            console.log(`   - Time: ${new Date(lastLog.timestamp).toLocaleString()}`);
        }
    } else {
        console.log('   No access logs found');
    }
    
    // Test 4: Current user check
    console.log('\n4. Current User Status:');
    const userSession = localStorage.getItem('cep-user-v2') || sessionStorage.getItem('cep-user-v2-session');
    if (userSession) {
        const user = JSON.parse(userSession);
        console.log(`   Logged in as: ${user.email}`);
        console.log(`   User Tier: ${user.tier}`);
        console.log(`   Access Level: ${user.tier === 'Super Admin' ? 'Unrestricted' : 'IP Restricted'}`);
    } else {
        console.log('   No user logged in');
    }
    
    console.log('\n=== Test Complete ===');
    console.log('\nTo test access restrictions:');
    console.log('1. Login as a non-Super Admin user');
    console.log('2. Check if access is denied from unauthorized IPs');
    console.log('3. Verify Super Admin can access from any IP');
    console.log('4. Check IP Security tab in Settings for access logs');
}

// Run the test
testIpSecurity();