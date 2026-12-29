import * as React from 'react';
import { Box, Button, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import { useTranslation } from 'react-i18next';
import browser from 'webextension-polyfill';
import { BackgroundManager } from '../Background/BackgroundManager';
import { FieldOptions, LoginFields, loginFieldKey, readLoginFields } from '../Settings/LoginFields';

interface PageFields {
  key?: string;
  options?: FieldOptions;
  saved?: LoginFields;
  hint?: 'reload' | 'unavailable';
}

export default function LoginFieldControls() {
  const [t] = useTranslation('global');
  const [page, setPage] = React.useState<PageFields>();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    let retry: number | undefined;
    async function load(): Promise<PageFields> {
      const tab = await BackgroundManager.getCurrentTab();
      if (!tab?.id || !tab.url) return { hint: 'unavailable' };
      const key = await loginFieldKey(tab.url, tab.incognito);
      if (!key) return { hint: 'unavailable' };
      const saved = await readLoginFields(key);
      // A tab opened before the update may still have the previous content script.
      const options: FieldOptions | undefined = await browser.tabs
        .sendMessage(tab.id, { type: 'login-field-options' }, { frameId: 0 })
        .catch(() => undefined);
      return { key, saved, options, hint: options ? undefined : 'reload' };
    }
    // Sign-in dialogs sometimes mount their inputs after the popup opens.
    async function refresh(attempt: number) {
      const result = await load().catch(() => ({ hint: 'reload' } as PageFields));
      if (cancelled) return;
      setPage(result);
      if (result.options?.passwordHint === 'missing' && attempt < 3) {
        retry = window.setTimeout(() => refresh(attempt + 1), 400 * (attempt + 1));
      }
    }
    void refresh(0);
    return () => {
      cancelled = true;
      window.clearTimeout(retry);
    };
  }, []);

  if (!page) return null;
  const { key, options, saved } = page;
  const hint = page.hint ?? options?.passwordHint;

  async function update(next?: LoginFields) {
    if (!key) return;
    setBusy(true);
    setError(false);
    try {
      if (next) await browser.storage.local.set({ [key]: next });
      else await browser.storage.local.remove(key);
      setPage({ ...page, saved: next });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  function remember(role: keyof LoginFields) {
    const signature = options?.[role];
    const selected = !!signature && saved?.[role] === signature;
    return (
      <Button
        disabled={busy || !signature || selected}
        aria-pressed={selected}
        sx={{ '&.Mui-disabled': { color: 'text.secondary' } }}
        startIcon={selected ? <CheckIcon /> : undefined}
        onClick={() => update({ ...saved, [role]: signature })}
      >
        {t(role === 'password' ? 'login-fields.remember-password' : 'login-fields.remember-username')}
      </Button>
    );
  }

  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', px: 1, py: 0.5, display: 'grid', justifyItems: 'start' }}>
      {remember('password')}
      {hint && (
        <Typography role="status" variant="caption" color="text.secondary" sx={{ px: '5px', maxWidth: '19rem' }}>
          {t(`login-fields.${hint}`)}
        </Typography>
      )}
      {options?.username && remember('username')}
      {saved && (
        <Button disabled={busy} color="inherit" onClick={() => update()}>
          {t('login-fields.forget')}
        </Button>
      )}
      {error && (
        <Typography role="alert" variant="caption" color="error">
          {t('login-fields.error')}
        </Typography>
      )}
    </Box>
  );
}
