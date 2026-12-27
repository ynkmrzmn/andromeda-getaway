import { firebaseConfig } from './config.js';

// Both back ends offer the same functions, so the pages never need to know which is running.
export const isPreview = firebaseConfig.apiKey.includes('PASTE');

export async function openStore() {
  const mod = await import(isPreview ? './store-preview.js' : './store-firebase.js');
  return mod.create();
}
