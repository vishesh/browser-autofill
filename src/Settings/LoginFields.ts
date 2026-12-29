import browser from 'webextension-polyfill';

export type LoginFields = Partial<Record<'username' | 'password', string>>;

export interface FieldOptions extends LoginFields {
  passwordHint?: 'focus' | 'unsupported' | 'missing' | 'embedded';
}

// Keep URLs and page-provided identifiers out of extension storage.
export async function fingerprint(parts: string[]): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(parts));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function loginFieldKey(url: string, incognito: boolean): Promise<string | null> {
  if (incognito || !url.startsWith('https://')) return null;
  const { origin, pathname } = new URL(url);
  return 'login-fields.v1.' + (await fingerprint([origin, pathname]));
}

export async function readLoginFields(key: string | null): Promise<LoginFields | undefined> {
  if (!key) return undefined;
  return (await browser.storage.local.get(key))[key];
}
