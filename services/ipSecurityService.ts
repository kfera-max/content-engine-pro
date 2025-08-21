import { UserTier } from '../types';

// Allowed IP addresses for non-super admin users
const ALLOWED_IPS = [
  '14.63.67.93', // External allowed IP
];

// Internal IP ranges (private networks)
const INTERNAL_IP_RANGES = [
  { start: '10.0.0.0', end: '10.255.255.255' },
  { start: '172.16.0.0', end: '172.31.255.255' },
  { start: '192.168.0.0', end: '192.168.255.255' },
  { start: '127.0.0.0', end: '127.255.255.255' }, // localhost
];

/**
 * Convert IP address string to number for comparison
 */
function ipToNumber(ip: string): number {
  const parts = ip.split('.');
  if (parts.length !== 4) return 0;
  
  return parts.reduce((sum, part, index) => {
    return sum + (parseInt(part) * Math.pow(256, 3 - index));
  }, 0);
}

/**
 * Check if IP is within a range
 */
function isIpInRange(ip: string, start: string, end: string): boolean {
  const ipNum = ipToNumber(ip);
  const startNum = ipToNumber(start);
  const endNum = ipToNumber(end);
  
  return ipNum >= startNum && ipNum <= endNum;
}

/**
 * Check if IP is an internal/private IP
 */
function isInternalIp(ip: string): boolean {
  return INTERNAL_IP_RANGES.some(range => 
    isIpInRange(ip, range.start, range.end)
  );
}

/**
 * Get client IP address from various sources
 */
export async function getClientIp(): Promise<string> {
  try {
    // Try to get IP from an external service
    const response = await fetch('https://api.ipify.org?format=json');
    if (response.ok) {
      const data = await response.json();
      return data.ip;
    }
  } catch (error) {
    console.error('Failed to get IP from external service:', error);
  }
  
  // Fallback to localhost if we can't get the real IP
  return '127.0.0.1';
}

/**
 * Check if a user with given tier can access from current IP
 */
export async function checkIpAccess(userTier: UserTier): Promise<{ allowed: boolean; ip: string; reason?: string }> {
  // Super Admin can access from anywhere
  if (userTier === UserTier.SUPER_ADMIN) {
    const ip = await getClientIp();
    return { allowed: true, ip, reason: 'Super Admin - unrestricted access' };
  }
  
  const clientIp = await getClientIp();
  
  // Check if IP is in allowed list
  if (ALLOWED_IPS.includes(clientIp)) {
    return { allowed: true, ip: clientIp, reason: 'Allowed external IP' };
  }
  
  // Check if IP is internal
  if (isInternalIp(clientIp)) {
    return { allowed: true, ip: clientIp, reason: 'Internal network IP' };
  }
  
  // IP not allowed
  return { 
    allowed: false, 
    ip: clientIp, 
    reason: `Access denied from IP ${clientIp}. Only allowed from specified IPs or internal network.` 
  };
}

/**
 * Log IP access attempt
 */
export function logIpAccess(email: string, ip: string, allowed: boolean, userTier: UserTier): void {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    email,
    ip,
    allowed,
    userTier
  };
  
  // Store in localStorage for audit
  const logs = JSON.parse(localStorage.getItem('cep-ip-access-logs') || '[]');
  logs.push(logEntry);
  
  // Keep only last 100 entries
  if (logs.length > 100) {
    logs.splice(0, logs.length - 100);
  }
  
  localStorage.setItem('cep-ip-access-logs', JSON.stringify(logs));
  
  console.log(`[IP Security] ${timestamp} - ${email} (${userTier}) from ${ip}: ${allowed ? 'ALLOWED' : 'DENIED'}`);
}