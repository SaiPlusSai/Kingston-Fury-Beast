import { gcm } from '@noble/ciphers/aes';
import { bytesToHex, hexToBytes } from '@noble/ciphers/utils';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const keyName = 'halo.mobile.offline-key';
let keyPromise: Promise<Uint8Array> | undefined;

function loadKey() {
  return (keyPromise ??= (async () => {
    const saved = await SecureStore.getItemAsync(keyName);
    if (saved) return hexToBytes(saved);
    const key = await Crypto.getRandomBytesAsync(32);
    await SecureStore.setItemAsync(keyName, bytesToHex(key));
    return key;
  })().catch((error: unknown) => {
    keyPromise = undefined;
    throw error;
  }));
}

const asciiBytes = (text: string) =>
  Uint8Array.from(text, (character) => character.charCodeAt(0));

export async function seal(storageKey: string, plain: string) {
  const key = await loadKey();
  const nonce = await Crypto.getRandomBytesAsync(12);
  const cipher = gcm(key, nonce, asciiBytes(encodeURIComponent(storageKey)));
  return (
    bytesToHex(nonce) +
    bytesToHex(cipher.encrypt(asciiBytes(encodeURIComponent(plain))))
  );
}

export async function open(storageKey: string, encrypted: string) {
  const key = await loadKey();
  const cipher = gcm(
    key,
    hexToBytes(encrypted.slice(0, 24)),
    asciiBytes(encodeURIComponent(storageKey))
  );
  const bytes = cipher.decrypt(hexToBytes(encrypted.slice(24)));
  const chunks: string[] = [];
  for (let index = 0; index < bytes.length; index += 4096) {
    chunks.push(String.fromCharCode(...bytes.subarray(index, index + 4096)));
  }
  return decodeURIComponent(chunks.join(''));
}
