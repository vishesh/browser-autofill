import { FieldOptions, fingerprint, LoginFields } from '../Settings/LoginFields';

export function fieldRole(input: HTMLInputElement): keyof LoginFields | undefined {
  if (input.autocomplete.split(/\s+/).some(token => token === 'new-password' || token === 'one-time-code' || token.startsWith('cc-'))) {
    return undefined;
  }
  if (input.type === 'password') return 'password';
  if (input.autocomplete.split(/\s+/).includes('current-password')) return undefined;
  if (['text', 'email', 'tel'].includes(input.type)) return 'username';
}

function visible(element: Element, checkBounds = true): boolean {
  const view = element.ownerDocument.defaultView;
  if (!view || !element.isConnected) return false;
  if (checkBounds) {
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.right <= 0 || rect.bottom <= 0 || rect.left >= view.innerWidth || rect.top >= view.innerHeight) return false;
  }
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (node.matches('[inert], [aria-hidden="true"]')) return false;
    const style = view.getComputedStyle(node);
    if (style.visibility !== 'visible' || style.opacity === '0') return false;
  }
  const root = element.getRootNode();
  if (root.nodeType === Node.DOCUMENT_FRAGMENT_NODE) return visible((root as ShadowRoot).host, false);
  if (element.ownerDocument === document) return true;
  const frame = view.frameElement;
  return !!frame && view.document === element.ownerDocument && visible(frame);
}

export function isUsable(input: HTMLInputElement): boolean {
  return !input.readOnly && !input.matches(':disabled') && visible(input);
}

// Only follow open roots and documents the embedding page can access.
function frameDocument(frame: HTMLIFrameElement): Document | null {
  try {
    const child = frame.contentDocument;
    if (!child || child.defaultView?.origin !== window.origin) return null;
    return child.location.origin === location.origin || ['about:blank', 'about:srcdoc'].includes(child.URL) ? child : null;
  } catch {
    // The frame may have navigated while the popup was opening.
    return null;
  }
}

function focusedElement(root: Document | ShadowRoot = document): Element | null {
  const active = root.activeElement;
  if (active?.shadowRoot?.activeElement) return focusedElement(active.shadowRoot);
  if (active?.localName === 'iframe') {
    const child = frameDocument(active as HTMLIFrameElement);
    if (child) return focusedElement(child);
  }
  return active;
}

interface Candidate {
  input: HTMLInputElement;
  scope: string[];
}

function collectInputs(root: Document | ShadowRoot, scope: string[], inputs: Candidate[]) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  for (let current = walker.nextNode(); current; current = walker.nextNode()) {
    const node = current as Element;
    if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
    if (node.localName === 'input') {
      const input = node as HTMLInputElement;
      if (fieldRole(input) && isUsable(input)) inputs.push({ input, scope });
    } else if (node.shadowRoot) {
      collectInputs(node.shadowRoot, [...scope, 'shadow', node.localName, node.id], inputs);
    } else if (node.localName === 'iframe') {
      const child = frameDocument(node as HTMLIFrameElement);
      if (child && visible(node)) {
        collectInputs(child, [...scope, 'frame', node.id, child.location.pathname], inputs);
      }
    }
  }
}

function unique(inputs: HTMLInputElement[]) {
  return inputs.length === 1 ? inputs[0] : undefined;
}

// Prefer a stable name over a generated ID. Never use field values or DOM positions.
async function choices() {
  const candidates: Candidate[] = [];
  collectInputs(document, [], candidates);
  return Promise.all(
    candidates.map(async ({ input, scope }) => {
      const role = fieldRole(input)!;
      const form = input.form;
      const formName = form?.getAttribute('name') || form?.getAttribute('id') || '';
      const identity = input.name ? ['name', input.name] : input.id ? ['id', input.id] : ['autocomplete', input.autocomplete];
      const signature = await fingerprint([...scope, role, input.type, form ? 'form' : '', formName, ...identity]);
      return { input, role, signature };
    }),
  );
}

export async function loginFieldOptions(recentInput?: HTMLInputElement): Promise<FieldOptions> {
  const active = focusedElement();
  if (active?.localName === 'iframe') return { passwordHint: 'embedded' };
  const focused = active === document.body && recentInput?.isConnected ? recentInput : active;
  const candidates = await choices();
  const passwords = candidates.filter(item => item.role === 'password');
  const focusedPassword = focused?.matches('input[type=password]');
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
  const sameFormAs = (a: HTMLInputElement, b: HTMLInputElement) => a.getRootNode() === b.getRootNode() && a.form === b.form;
  // A stale or ambiguous choice must never redirect a password to a different input.
  const anchor = password ?? username;
  if (!anchor || (username && password && !sameFormAs(username, password))) {
    return { usernames: [], passwords: [] };
  }
  const sameForm = candidates.map(item => item.input).filter(input => sameFormAs(input, anchor));
  // Multi-step forms can show only one of the two remembered inputs at a time.
  const user = fields.username ? username : unique(sameForm.filter(input => fieldRole(input) === 'username' && isUsername(input)));
  const pass = fields.password ? password : unique(sameForm.filter(input => fieldRole(input) === 'password'));
  return { usernames: user ? [user] : [], passwords: pass ? [pass] : [] };
}
