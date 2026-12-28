import * as React from 'react';
import List from '@mui/material/List';
import { NativeAppApi } from '../Messaging/NativeAppApi';
import { AutoFillCredential } from '../Messaging/Protocol/AutoFillCredential';
import { useEffect, useState } from 'react';
import CredentialsListItem from './CredentialsListItem';
import LoginFieldControls from './LoginFieldControls';
import NoResultsFoundPopupComponent from './NoResultsFoundPopupComponent';
import { BackgroundManager } from '../Background/BackgroundManager';
import { Box, IconButton, CircularProgress, Typography } from '@mui/material';
import SearchBar, { SearchMode } from '../Shared/Components/SearchBar';
import { useTranslation } from 'react-i18next';
import CredentialDetails from '../Shared/Components/CredentialDetails';
import { Add, ArrowBack } from '@mui/icons-material';
import { WellKnownField } from '../Messaging/Protocol/WellKnownField';
import { SettingsStore } from '../Settings/SettingsStore';
import { Settings } from '../Settings/Settings';

import browser from 'webextension-polyfill';
import { Utils } from '../Utils';

interface CurrentTabCredentialsComponentProps {
  showToast: (message: string) => void;
  initScrollbars: () => void;
}

function CurrentTabCredentialsComponent({ showToast, initScrollbars }: CurrentTabCredentialsComponentProps) {
  const nativeAppApi = NativeAppApi.getInstance();
  const [loading, setLoading] = useState(true);
  const [credentials, setCredentials] = useState<AutoFillCredential[]>(() => []);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [credentialResultsCompleted, setCredentialResultsCompleted] = React.useState(true);
  const [selectedCredential, setSelectedCredential] = useState<AutoFillCredential | null>(null);
  const [settings, setSettings] = React.useState<Settings>(new Settings());
  const generation = React.useRef(0);
  const fetchingPage = React.useRef(false);
  const list = React.useRef<HTMLDivElement>(null);

  const [t] = useTranslation('global');

  useEffect(() => {
    const getStoredSettings = async () => {
      const stored = await SettingsStore.getSettings();
      setSettings(stored);
    };

    getStoredSettings();
    bindSearchOrUrlResults();
    initScrollbars();
  }, []);

  const handleSearchChange = async (searchText: string) => {
    bindSearchOrUrlResults(searchText);
  };

  const getNext = async () => {
    if (fetchingPage.current || credentialResultsCompleted || loading) return;
    fetchingPage.current = true;
    const request = generation.current;
    try {
      const page = (searchQuery ? await search(searchQuery, credentials.length) : await getCredentialsForCurrentUrl(credentials.length)) ?? [];
      if (request === generation.current) {
        setCredentials((previous) => [...previous, ...page]);
        setCredentialResultsCompleted(page.length < nativeAppApi.credentialResultsPageSize);
      }
    } finally {
      if (request === generation.current) fetchingPage.current = false;
    }
  };

  const bindSearchOrUrlResults = async (text = '') => {
    const request = ++generation.current;
    const query = text.trim();
    fetchingPage.current = false;
    setSearchQuery(query);
    setSearching(Boolean(query));
    setSelectedCredential(null);
    setLoading(true);
    const page = (query ? await search(query) : await getCredentialsForCurrentUrl()) ?? [];
    if (request !== generation.current) return;
    setCredentials(page);
    setCredentialResultsCompleted(page.length < nativeAppApi.credentialResultsPageSize);
    setLoading(false);
    if (list.current) list.current.scrollTop = 0;
  };

  const search = async (
    query: string,
    skip = 0,
    take: number = nativeAppApi.credentialResultsPageSize,
  ): Promise<AutoFillCredential[] | undefined> => {
    const response = await NativeAppApi.getInstance().search(query, skip, take);

    return response ? response.results : undefined;
  };

  const getCredentialsForCurrentUrl = async (skip = 0, take = nativeAppApi.credentialResultsPageSize): Promise<AutoFillCredential[] | undefined> => {
    const tab = await BackgroundManager.getCurrentTab();
    const url = tab ? tab.url : undefined;
    const tabId = tab?.id;

    if (!url || !tabId) {
      return;
    }

    const response = await NativeAppApi.getInstance().credentialsForUrl(url, skip, take);

    return response ? response.results : undefined;
  };

  const handleCreateNewEntry = async (): Promise<void> => {
    const tab = await BackgroundManager.getCurrentTab();
    const url = tab ? tab.url : undefined;
    const tabId = tab?.id;

    if (!url || !tabId) {
      return;
    }

    await BackgroundManager.getInstance().openCreateNewDialog(tabId);

    window.close();
  };

  const onItemClicked = async (credential: AutoFillCredential): Promise<void> => {
    const tab = await BackgroundManager.getCurrentTab();
    const url = tab ? tab.url : undefined;
    const tabId = tab?.id;

    if (!url || !tabId) {
      return;
    }

    await BackgroundManager.getInstance().fillWithCredential(tabId, credential);

    window.close();
  };

  const onItemClickedAlternative = (credential: AutoFillCredential) => {
    setSelectedCredential(credential);
  };

  const onCopyUsername = (credential: AutoFillCredential, notifyAction = true) => {
    NativeAppApi.getInstance().copyField(credential.databaseId, credential.uuid, WellKnownField.username);

    if (notifyAction) {
      showToast(t('notification-toast.username-copied'));
    }
  };

  const onCopyPassword = (credential: AutoFillCredential, notifyAction = true) => {
    NativeAppApi.getInstance().copyField(credential.databaseId, credential.uuid, WellKnownField.password);

    if (notifyAction) {
      showToast(t('notification-toast.password-copied'));
    }
  };

  const onCopyTotp = (credential: AutoFillCredential, notifyAction = true) => {
    NativeAppApi.getInstance().copyField(credential.databaseId, credential.uuid, WellKnownField.totp, true);

    if (notifyAction) {
      showToast(t('notification-toast.totp-copied'));
    }
  };

  const onCopy = async (value: string) => {
    const resp = await NativeAppApi.getInstance().copyString(value);

    return resp?.success ?? false;
  };

  const onRedirectUrl = async (newUrl: string): Promise<void> => {
    await browser.tabs.create({ url: newUrl });
  };

  const getStatus = async () => {
    return await NativeAppApi.getInstance().getStatus();
  };

  const grouped = new Map<string, AutoFillCredential[]>();
  for (const credential of credentials) {
    const group = grouped.get(credential.databaseName);
    if (group) group.push(credential);
    else grouped.set(credential.databaseName, [credential]);
  }

  const back = () => {
    const id = selectedCredential?.uuid;
    setSelectedCredential(null);
    requestAnimationFrame(() => list.current?.querySelector<HTMLButtonElement>(`[data-credential-id="${CSS.escape(id ?? '')}"]`)?.focus());
  };

  return (
    <Box sx={{ width: 'max-content', minWidth: '16rem', maxWidth: '22rem', bgcolor: 'background.paper' }}>
      <Box hidden={Boolean(selectedCredential)}>
        <Box sx={{ display: 'flex', alignItems: 'center', px: '4px', py: '3px', borderBottom: 1, borderColor: 'divider' }}>
          <SearchBar
            searchMode={SearchMode.Popup}
            autofocus
            setSearching={setSearching}
            setLoading={setLoading}
            handleSearchChange={handleSearchChange}
          />
          {!settings.hideCredentialDetailsOnPopup && (
            <IconButton title={t('general.create')} aria-label={t('general.create')} onClick={handleCreateNewEntry}>
              <Add fontSize="small" />
            </IconButton>
          )}
        </Box>
        <Box
          ref={list}
          sx={{ maxHeight: '17rem', overflowY: 'auto' }}
          onScroll={(event) => {
            const el = event.currentTarget;
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 24) void getNext();
          }}
        >
          {loading ? (
            <Box role="status" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, p: 1 }}>
              <CircularProgress size={14} />
              <Typography variant="body2">{t(searching ? 'general.searching' : 'general.loading')}</Typography>
            </Box>
          ) : credentials.length === 0 ? (
            <NoResultsFoundPopupComponent />
          ) : (
            Array.from(grouped, ([name, entries]) => (
              <List component="div" key={name} disablePadding aria-label={name}>
                <Typography noWrap component="div" variant="caption" color="text.secondary" sx={{ px: '8px', pt: '3px' }}>
                  {name}
                </Typography>
                {entries.map((credential) => (
                  <CredentialsListItem
                    key={credential.uuid}
                    credential={credential}
                    showActions={!settings.hideCredentialDetailsOnPopup}
                    onClick={settings.hideCredentialDetailsOnPopup ? onItemClicked : onItemClickedAlternative}
                  />
                ))}
              </List>
            ))
          )}
        </Box>
        <LoginFieldControls />
      </Box>
      {selectedCredential && (
        <Box
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              back();
            }
          }}
        >
          <IconButton autoFocus onClick={back} title={t('general.back')} aria-label={t('general.back')}>
            <ArrowBack fontSize="small" />
          </IconButton>
          <Box sx={{ maxHeight: '20rem', overflowY: 'auto' }}>
            <CredentialDetails
              credential={selectedCredential}
              getStatus={getStatus}
              onCopyUsername={onCopyUsername}
              onCopyPassword={onCopyPassword}
              onCopyTotp={onCopyTotp}
              onCopy={onCopy}
              onRedirectUrl={onRedirectUrl}
              notifyAction={showToast}
              showTitle
              showModified
              allowAutofillField={false}
              onFillSingleField={() => {}}
            />
          </Box>
        </Box>
      )}
    </Box>
  );
}

export default CurrentTabCredentialsComponent;
