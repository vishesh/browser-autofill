import * as React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import browser from 'webextension-polyfill';
import { BackgroundManager } from '../Background/BackgroundManager';
import { FieldChoice, LoginFields, loginFieldKey, readLoginFields } from '../Settings/LoginFields';

interface PageFields {
  key: string;
  choice: FieldChoice | null;
  saved?: LoginFields;
}

export default function LoginFieldControls() {
  const [t] = useTranslation('global');
  const [page, setPage] = React.useState<PageFields>();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    async function load() {
      const tab = await BackgroundManager.getCurrentTab();
      if (!tab?.id || !tab.url) return;
      const key = await loginFieldKey(tab.url, tab.incognito);
      if (!key) return;
      const choice = await browser.tabs.sendMessage(tab.id, { type: 'focused-login-field' }, { frameId: 0 });
      setPage({ key, choice, saved: await readLoginFields(key) });
    }
    // Restricted tabs and pages opened before extension installation have no content script.
    load().catch(() => setPage(undefined));
  }, []);

  if (!page || (!page.choice && !page.saved)) return null;
  const { key, choice, saved } = page;
  const remember = choice && saved?.[choice.role] !== choice.signature;

  async function update(next?: LoginFields) {
    setBusy(true);
    setError(false);
    try {
      if (next) await browser.storage.local.set({ [key]: next });
      else await browser.storage.local.remove(key);
      setPage({ key, choice, saved: next });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Box sx={{ borderTop: 1, borderColor: 'divider', px: 1, py: 0.5, display: 'grid', justifyItems: 'start' }}>
      {remember && (
        <Button disabled={busy} onClick={() => update({ ...saved, [choice.role]: choice.signature })}>
          {t(choice.role === 'password' ? 'login-fields.remember-password' : 'login-fields.remember-username')}
        </Button>
      )}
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
