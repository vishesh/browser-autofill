import { FieldOptions, fingerprint, LoginFields } from '../Settings/LoginFields';

export function fieldRole(input: HTMLInputElement): keyof LoginFields | undefined {
  if (input.autocomplete.split(/\s+/).some(token => token === 'new-password' || token === 'one-time-code' || token.startsWith('cc-'))) {
    return undefined;
  }
  if (input.type === 'password') return 'password';
  if (['text', 'email', 'tel'].includes(input.type)) return 'username';
}

export function isUsable(input: HTMLInputElement): boolean {
  if (!input.isConnected || input.readOnly || input.matches(':disabled') || input.closest('[inert], [aria-hidden="true"]')) return false;
  const rect = input.getBoundingClientRect();
  if (!rect.width || !rect.height || rect.right <= 0 || rect.bottom <= 0 || rect.left >= innerWidth || rect.top >= innerHeight) return false;
  for (let node: HTMLElement | null = input; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.visibility !== 'visible' || style.opacity === '0') return false;
  }
  return true;
}

function unique(inputs: HTMLInputElement[]) {
  return inputs.length === 1 ? inputs[0] : undefined;
}

// Prefer a stable name over a generated ID. Never use field values or DOM positions.
async function choices() {
  const candidates = Array.from(document.querySelectorAll('input')).filter(input => fieldRole(input) && isUsable(input));
  return Promise.all(
    candidates.map(async input => {
      const role = fieldRole(input)!;
      const form = input.form;
      const formName = form?.getAttribute('name') || form?.getAttribute('id') || '';
      const identity = input.name ? ['name', input.name] : input.id ? ['id', input.id] : ['autocomplete', input.autocomplete];
      const signature = await fingerprint([role, input.type, form ? 'form' : '', formName, ...identity]);
      return { input, role, signature };
    }),
  );
}

export async function loginFieldOptions(recentInput?: HTMLInputElement): Promise<FieldOptions> {
  const active = document.activeElement;
  const focused = active === document.body && recentInput?.isConnected ? recentInput : active;
  const candidates = await choices();
  const passwords = candidates.filter(item => item.role === 'password');
  const focusedPassword = focused instanceof HTMLInputElement && focused.type === 'password';
  const password = focusedPassword ? passwords.find(item => item.input === focused) : passwords.length === 1 ? passwords[0] : undefined;
  const username = candidates.find(item => item.role === 'username' && item.input === focused);

  function identifiable(item: (typeof candidates)[number]) {
    const { input, signature } = item;
    if (!input.name && !input.id && !/\b(username|current-password)\b/.test(input.autocomplete)) return false;
    return candidates.filter(other => other.signature === signature).length === 1;
  }

  const options: FieldOptions = {};
  if (username && identifiable(username)) options.username = username.signature;
  if (password && identifiable(password)) options.password = password.signature;
  else if (password) options.passwordHint = 'unsupported';
  else options.passwordHint = passwords.length ? 'focus' : 'missing';
  return options;
}

export async function resolveLoginFields(fields: LoginFields, isUsername: (input: HTMLInputElement) => boolean) {
  const candidates = await choices();
  const match = (role: keyof LoginFields) =>
    unique(candidates.filter(item => item.role === role && item.signature === fields[role]).map(item => item.input));
  const username = match('username');
  const password = match('password');
  // A stale or ambiguous choice must never redirect a password to a different input.
  if ((!username && !password) || (username && password && username.form !== password.form)) {
    return { usernames: [], passwords: [] };
  }
  const anchor = password ?? username;
  const sameForm = candidates.map(item => item.input).filter(input => input.form === anchor?.form);
  // Multi-step forms can show only one of the two remembered inputs at a time.
  const user = fields.username ? username : unique(sameForm.filter(input => fieldRole(input) === 'username' && isUsername(input)));
  const pass = fields.password ? password : unique(sameForm.filter(input => fieldRole(input) === 'password'));
  return { usernames: user ? [user] : [], passwords: pass ? [pass] : [] };
}
