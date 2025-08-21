/**
 * Simple encryption utility for localStorage data
 * Note: This is basic obfuscation. For production, use a proper backend with secure storage.
 */

// Generate a random key for the session (stored in memory only)
const sessionKey = crypto.randomUUID();

// Simple XOR encryption (basic obfuscation)
function xorEncrypt(text: string, key: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result); // Base64 encode for storage
}

// Simple XOR decryption
function xorDecrypt(encoded: string, key: string): string {
  const text = atob(encoded); // Base64 decode
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

/**
 * Encrypt sensitive data before storing in localStorage
 */
export function encryptData(data: any): string {
  const jsonString = JSON.stringify(data);
  return xorEncrypt(jsonString, sessionKey);
}

/**
 * Decrypt data from localStorage
 */
export function decryptData(encryptedData: string): any {
  try {
    const jsonString = xorDecrypt(encryptedData, sessionKey);
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('Failed to decrypt data');
    return null;
  }
}

/**
 * Secure storage wrapper for localStorage
 */
export const secureStorage = {
  setItem(key: string, value: any): void {
    const encrypted = encryptData(value);
    localStorage.setItem(key, encrypted);
  },
  
  getItem(key: string): any {
    const encrypted = localStorage.getItem(key);
    if (!encrypted) return null;
    return decryptData(encrypted);
  },
  
  removeItem(key: string): void {
    localStorage.removeItem(key);
  },
  
  clear(): void {
    localStorage.clear();
  }
};

/**
 * Hash sensitive data (one-way, non-reversible)
 */
export async function hashData(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}