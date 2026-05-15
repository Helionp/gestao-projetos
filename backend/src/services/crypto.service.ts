import CryptoJS from 'crypto-js';

const key = process.env.CRYPTO_KEY || 'default_key_change_in_production!!';

export function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, key).toString();
}

export function decrypt(cipherText: string): string {
  const bytes = CryptoJS.AES.decrypt(cipherText, key);
  return bytes.toString(CryptoJS.enc.Utf8);
}
