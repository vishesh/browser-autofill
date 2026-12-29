import * as React from 'react';
import MenuItem from '@mui/material/MenuItem';
import { AutoFillCredential } from '../Messaging/Protocol/AutoFillCredential';
import { Alert, Box, Button, IconButton, CircularProgress, Divider, MenuList, Paper, Snackbar, Typography } from '@mui/material';

import { LastKnownDatabasesItem, Settings } from '../Settings/Settings';
import { ExploreOffOutlined, SearchOff } from '@mui/icons-material';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SearchIcon from '@mui/icons-material/Search';
import CredentialDetails from '../Shared/Components/CredentialDetails';
import { InlineMenuCredentialItem } from './InlineMenuCredentialItem';
import { UnlockResponse } from '../Messaging/Protocol/UnlockResponse';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import HideInlineMenu from './HideInlineMenu';
import UnlockDatabasesMenu from './UnlockDatabasesMenu';
import CloseIcon from '@mui/icons-material/Close';

import { useCustomStyle } from '../Contexts/CustomStyleContext';
import { useTranslation } from 'react-i18next';
import SearchBar, { SearchMode } from '../Shared/Components/SearchBar';
import { SearchResponse } from '../Messaging/Protocol/SearchResponse';
import { Virtuoso } from 'react-virtuoso';
import { GetIconResponse } from '../Messaging/Protocol/GetIconResponse';
import { GetStatusResponse } from '../Messaging/Protocol/GetStatusResponse';
import { NativeAppApi } from '../Messaging/NativeAppApi';
import LargeTextView from '../Shared/Components/LargeTextView';
import { SettingsStore } from '../Settings/SettingsStore';
import { BackgroundManager } from '../Background/BackgroundManager';

export interface InlineMiniFieldMenuProps {
  status: GetStatusResponse | null;
  url: string;
  inlineMenuTruncatedHeight: string | null;
  unlockedDatabaseAvailable: boolean;
  credentials: AutoFillCredential[];
  getCredentials: (skip: number, take: number) => Promise<AutoFillCredential[]>;
  onCreateNewEntry: () => void;
  onUnlockDatabase: (databaseUuid: string) => Promise<UnlockResponse | null>;
  onFillWithCredential: (credential: AutoFillCredential) => Promise<void>;
  onFillSingleField: (text: string, appendValue?: boolean) => Promise<void>;
  unlockableDatabases: LastKnownDatabasesItem[];
  onCopyUsername: (credential: AutoFillCredential) => void;
  onCopyPassword: (credential: AutoFillCredential) => void;
  onCopyTotp: (credential: AutoFillCredential) => void;
  onCopy: (text: string) => Promise<boolean>;
  onRedirectUrl: (url: string) => void;
  refreshInlineMenu: () => void;
  hideInlineMenusForAWhile: () => void;
  showLargeTextView: () => void;
  beforeOpenSubMenu: (showDetails: boolean, restoreIframeSize?: boolean) => void;
  notifyAction: (message: string) => void;
  searchCredentials: (query: string, skip: number, take: number) => Promise<SearchResponse | null>;
  getIcon: (databaseId: string, nodeId: string) => Promise<GetIconResponse | null>;
  resize: () => void;
}

export default function InlineMiniFieldMenu(props: InlineMiniFieldMenuProps) {
  const nativeAppApi = NativeAppApi.getInstance();
  const pageSize = nativeAppApi.credentialResultsPageSize;
  const searchGeneration = React.useRef(0);
  const fetchingPage = React.useRef(false);
  const [settings, setSettings] = React.useState(() => new Settings());
  const [pendingUnlockDatabases, setPendingUnlockDatabases] = React.useState<Set<string>>(new Set());
  const [closeButton, setCloseButton] = React.useState(null);
  const [unlockButton, setUnlockButton] = React.useState(null);
  const [openHideMenu, setOpenHideMenu] = React.useState(false);

  const [openUnlockDatabasesMenu, setOpenUnlockDatabasesMenu] = React.useState(false);
  const { sizeHandler } = useCustomStyle();

  const [t] = useTranslation('global');
  const [loading, setLoading] = React.useState(true);
  const [searching, setSearching] = React.useState(false);
  const [credentials, setCredentials] = React.useState<AutoFillCredential[]>(() => []);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [credentialResultsCompleted, setCredentialResultsCompleted] = React.useState(true);
  const [showSearchBar, setShowSearchBar] = React.useState(false);

  const [popupVisible, setPopupVisible] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState('');

  const [showLargeTextView, setShowLargeTextView] = React.useState('');
  const largeTextViewString = credentials.find(entry => entry.uuid === showLargeTextView)?.password ?? '';

  React.useEffect(() => {
    bindSearchOrUrlResults();
  }, []);

  React.useEffect(() => {
    let active = true;
    SettingsStore.getSettings().then(stored => {
      if (active) {
        setSettings(stored);
        if (props.credentials.some(entry => entry.uuid === stored.uuidForLargeTextView)) {
          setShowLargeTextView(stored.uuidForLargeTextView);
        }
      }
    });
    return () => { active = false; };
  }, [props.credentials]);

  const getUrl = async () => {
    const tab = await BackgroundManager.getCurrentTab();
    let url = tab ? tab.url : undefined;
    return Settings.prepUrlPageForDoNotRunList(url ?? '');
  };

  const handleOpenHideMenu = (event: any) => {
    props.beforeOpenSubMenu(true);
    setCloseButton(event.currentTarget);

    setTimeout(() => {
      setOpenHideMenu(true);
    }, 50);
  };

  const handleBackLargetextView = async () => {
    const settings = await SettingsStore.getSettings();
    settings.uuidForLargeTextView = String();
    SettingsStore.setSettings(settings);
    setShowLargeTextView(String());
  };

  const handleOpenLargeTextView = async (uuid: string) => {
    const settings = await SettingsStore.getSettings();
    settings.uuidForLargeTextView = uuid;

    SettingsStore.setSettings(settings);
    props.showLargeTextView();
    setShowLargeTextView(uuid);
  };

  const handleDismissButton = () => {
    let message = t('notification-toast.hide-for-a-while');
    props.hideInlineMenusForAWhile();
    props.notifyAction(message);
  };

  const handleOpenUnlockDatabasesMenu = (event: any) => {
    if (props.unlockableDatabases.length == 1) {
      handleUnlockDatabase(props.unlockableDatabases[0].uuid);
    } else {
      props.beforeOpenSubMenu(true);
      setUnlockButton(event.currentTarget);

      setTimeout(() => {
        setOpenUnlockDatabasesMenu(true);
      }, 50);
    }
  };

  const handleCredentialClick = (credential: AutoFillCredential) => {
    props.onFillWithCredential(credential);
  };

  const handleCopyUsername = (credential: AutoFillCredential, notifyAction = true) => {
    props.onCopyUsername(credential);

    if (notifyAction) {
      props.notifyAction(t('notification-toast.username-copied'));
    }
  };
  const handleCopyPassword = (credential: AutoFillCredential, notifyAction = true) => {
    props.onCopyPassword(credential);

    if (notifyAction) {
      props.notifyAction(t('notification-toast.password-copied'));
    }
  };
  const handleCopyTotp = (credential: AutoFillCredential, notifyAction = true) => {
    props.onCopyTotp(credential);

    if (notifyAction) {
      props.notifyAction(t('notification-toast.totp-copied'));
    }
  };

  const handleCreateNewEntry = () => {
    props.onCreateNewEntry();
  };

  const handleUnlockDatabase = async (databaseUuid: string) => {
    if (pendingUnlockDatabases.size) return;
    setPendingUnlockDatabases(new Set([databaseUuid]));
    try {
      const unlockResponse = await props.onUnlockDatabase(databaseUuid);
      if (unlockResponse?.success) props.refreshInlineMenu();
    } catch {
      // A disconnected background process can reject the request. Leave the menu available for retry.
    } finally {
      setPendingUnlockDatabases(new Set());
    }
  };

  const bindSearchOrUrlResults = async (text = '') => {
    const query = text.trim();
    const generation = ++searchGeneration.current;
    fetchingPage.current = false;
    setSearchQuery(query);
    setSearching(Boolean(query));
    setLoading(true);
    const entries = query ? (await props.searchCredentials(query, 0, pageSize))?.results ?? [] : props.credentials;
    if (generation !== searchGeneration.current) return;
    setCredentials(entries);
    setCredentialResultsCompleted(entries.length < pageSize);
    setLoading(false);
  };

  const getNext = async () => {
    if (loading || fetchingPage.current || credentialResultsCompleted) return;
    fetchingPage.current = true;
    const generation = searchGeneration.current;
    try {
      const entries = searchQuery
        ? (await props.searchCredentials(searchQuery, credentials.length, pageSize))?.results ?? []
        : await props.getCredentials(credentials.length, pageSize);
      if (generation === searchGeneration.current) {
        setCredentials(previous => [...previous, ...entries]);
        setCredentialResultsCompleted(entries.length < pageSize);
      }
    } finally {
      if (generation === searchGeneration.current) fetchingPage.current = false;
    }
  };

  const Footer = () => {
    return credentialResultsCompleted || credentials.length === 0 ? null : (
      <div
        style={{
          padding: '2rem',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <CircularProgress size="1rem" />
      </div>
    );
  };

  const handleToastClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === 'clickaway') {
      return;
    }

    setPopupVisible(false);
  };

  const handleHandleCloseHieMenu = () => {
    setOpenHideMenu(false);
    props.beforeOpenSubMenu(true, true);
  };

  const showToast = (value: string) => {
    setToastMessage(value);
    setPopupVisible(true);
  };

  const [details, setDetails] = React.useState<AutoFillCredential | null>(null);
  const [pickerWidth, setPickerWidth] = React.useState(0);
  const surface = React.useRef<HTMLDivElement>(null);

  React.useLayoutEffect(() => {
    if (!surface.current) return;
    const observer = new ResizeObserver(() => props.resize());
    observer.observe(surface.current);
    return () => observer.disconnect();
  }, [props.resize]);

  const renderCredential = (credential: AutoFillCredential) => (
    <InlineMenuCredentialItem
      key={credential.uuid}
      credential={credential}
      settings={settings}
      openDetails={entry => {
        setPickerWidth(surface.current?.clientWidth ?? 0);
        setDetails(entry);
      }}
      handleCredentialClick={handleCredentialClick}
      handleCopyUsername={handleCopyUsername}
      handleCopyPassword={handleCopyPassword}
      handleCopyTotp={handleCopyTotp}
      getIcon={props.getIcon}
      handleOpenLargeTextView={handleOpenLargeTextView}
    />
  );

  const closeDetails = () => {
    setDetails(null);
    requestAnimationFrame(() => {
      surface.current?.querySelector<HTMLButtonElement>(`[data-details-id="${CSS.escape(details?.uuid ?? '')}"]`)?.focus();
    });
  };

  return (
    <Paper
      ref={surface}
      sx={{
        display: 'inline-block',
        width: 'max-content',
        maxWidth: showLargeTextView ? '24rem' : '17rem',
        minWidth: showSearchBar ? '11rem' : '8.5rem',
        borderRadius: '4px',
        overflow: 'hidden',
        boxShadow: '0 2px 5px rgba(0, 0, 0, 0.18)',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      {details ? (
        <Box
          sx={{
            width: `clamp(12rem, ${pickerWidth}px, 16rem)`,
            maxHeight: sizeHandler.getInlineMenuHeight(props.inlineMenuTruncatedHeight),
            overflowY: 'auto',
          }}
          onKeyUp={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              closeDetails();
            }
          }}
        >
          <Box
            sx={{
              position: 'sticky',
              top: 0,
              zIndex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              px: '4px',
              bgcolor: 'background.paper',
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <IconButton autoFocus title={t('general.back')} aria-label={t('general.back')} onClick={closeDetails}>
              <ArrowBackIcon sx={{ fontSize: 16 }} />
            </IconButton>
            <Typography noWrap variant="body2">
              {details.username || details.title}
            </Typography>
          </Box>
          <CredentialDetails
            key={details.uuid}
            credential={details}
            getStatus={async () => props.status}
            onCopyUsername={() => {
              handleCopyUsername(details, false);
              closeDetails();
            }}
            onCopyPassword={() => {
              handleCopyPassword(details, false);
              closeDetails();
            }}
            onCopyTotp={() => {
              handleCopyTotp(details, false);
              closeDetails();
            }}
            onCopy={async (text) => {
              const copied = await props.onCopy(text);
              closeDetails();
              return copied;
            }}
            onRedirectUrl={(url) => {
              props.onRedirectUrl(url);
              closeDetails();
            }}
            onFillSingleField={props.onFillSingleField}
            notifyAction={showToast}
            showTitle={false}
            showModified={false}
            allowAutofillField
          />
        </Box>
      ) : (
        <>
          {!showLargeTextView && (
            <MenuList
              autoFocusItem={false}
              disabledItemsFocusable={true}
              sx={{
                py: '3px',
                '& .MuiMenuItem-root': { mx: '3px', my: '1px', borderRadius: '2px', minHeight: 28 },
                '& .Mui-disabled': { whiteSpace: 'normal' },
                ...(!props.unlockedDatabaseAvailable && {
                  maxHeight: `max(40px, ${sizeHandler.getInlineMenuHeight(props.inlineMenuTruncatedHeight)})`,
                  overflowY: 'auto',
                }),
              }}
            >
              {!props.unlockedDatabaseAvailable ? (
                props.unlockableDatabases.map(database => (
                  <MenuItem
                    key={database.uuid}
                    disabled={pendingUnlockDatabases.size > 0}
                    onClick={() => handleUnlockDatabase(database.uuid)}
                    sx={{ gap: '6px', px: '6px' }}
                  >
                    {pendingUnlockDatabases.has(database.uuid) ? (
                      <CircularProgress color="inherit" size={16} />
                    ) : (
                      <LockOpenIcon sx={{ fontSize: 16 }} />
                    )}
                    <Typography variant="body2" noWrap title={database.nickName}>
                      {t('inline-mini-field-menu.unlock', { database: database.nickName })}
                    </Typography>
                  </MenuItem>
                ))
              ) : !loading ? (
                <Box>
                  {credentials.length === 0 && (
                    <Box>
                      <MenuItem disabled dense>
                        <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center', pb: 1, pt: 1 }}>
                          <SearchOff />
                          {t('inline-mini-field-menu.no-matching-entries-found')}
                        </Box>
                      </MenuItem>
                    </Box>
                  )}

                  {(credentials.length <= 3 && !searching) || (credentials.length <= 2 && searching) ? (
                    credentials.map(renderCredential)
                  ) : (
                    <Box sx={{ maxHeight: sizeHandler.getInlineMenuHeight(props.inlineMenuTruncatedHeight) }}>
                      {/* Virtual rows are absolutely positioned and cannot contribute intrinsic width. */}
                      <Box
                        aria-hidden
                        sx={{ display: 'grid', height: 0, overflow: 'hidden', visibility: 'hidden', typography: 'body2' }}
                      >
                        {credentials.map((entry) => (
                          <span
                            key={entry.uuid}
                            style={{ gridArea: '1 / 1', whiteSpace: 'nowrap', paddingInlineEnd: entry.totp.length ? '10em' : '7em' }}
                          >
                            {entry.username || entry.title}
                          </span>
                        ))}
                      </Box>
                      <Virtuoso
                        style={{
                          minHeight: `${credentials.length === 0 ? '0px' : sizeHandler.getInlineMenuHeight(props.inlineMenuTruncatedHeight)}`,
                          cursor: 'pointer',
                        }}
                        data={credentials}
                        overscan={48}
                        endReached={() => {
                          if (!credentialResultsCompleted) {
                            getNext();
                          }
                        }}
                        itemContent={(_, credential) => renderCredential(credential)}
                        components={{ Footer }}
                      />
                    </Box>
                  )}
                </Box>
              ) : (
                <div style={{ textAlign: 'center', paddingTop: '10px', paddingBottom: '10px' }}>
                  <CircularProgress size="1rem" />
                  <Box>
                    <Typography color="text.secondary" variant="body2" sx={{ textAlign: 'center' }}>
                      {searching ? t('general.searching') : t('general.loading')}
                    </Typography>
                  </Box>
                </div>
              )}

              {!props.unlockedDatabaseAvailable && props.unlockableDatabases.length === 0 && (
                <MenuItem disabled dense>
                  <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center', pt: '5px' }}>
                    <ExploreOffOutlined />
                    {t('inline-mini-field-menu.no-autofill-enabled-databases')}
                  </Box>
                </MenuItem>
              )}
            </MenuList>
          )}

          {showLargeTextView && (
            <Box
              sx={{
                overflowY: 'auto',
                width: sizeHandler.getInlineMenuWidth(),
                maxHeight: sizeHandler.getInlineMenuHeight(props.inlineMenuTruncatedHeight),
                mt: 1,
                mb: 1,
              }}
            >
              <LargeTextView onFillSingleField={props.onFillSingleField} status={props.status} text={largeTextViewString} />
            </Box>
          )}

          {showSearchBar && !showLargeTextView && (
            <Box>
              <SearchBar
                searchMode={SearchMode.InlineMenu}
                autofocus={true}
                setSearching={setSearching}
                setLoading={setLoading}
                handleSearchChange={bindSearchOrUrlResults}
                onDismissButon={() => {
                  setShowSearchBar(false);
                }}
              />
            </Box>
          )}

          {(!showSearchBar || (showSearchBar && showLargeTextView)) && (
            <Box>
              <Divider sx={{ mx: '6px' }} />

              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px',
                  px: '4px',
                  py: '2px',
                  color: 'action.active',
                  '& .MuiIconButton-root': { width: 24, height: 24, p: 0 },
                  '& .MuiSvgIcon-root': { fontSize: 16 },
                }}
              >
                {showLargeTextView ? (
                  <IconButton title={t('general.back')} aria-label={t('general.back')} onClick={handleBackLargetextView}>
                    <ArrowBackIcon />
                  </IconButton>
                ) : (
                  <>
                    {props.unlockedDatabaseAvailable && (
                      <>
                        <IconButton title={t('general.create')} aria-label={t('general.create')} onClick={handleCreateNewEntry}>
                          <AddIcon />
                        </IconButton>
                        <IconButton title={t('general.search')} aria-label={t('general.search')} onClick={() => setShowSearchBar(true)}>
                          <SearchIcon />
                        </IconButton>
                      </>
                    )}
                    {props.unlockedDatabaseAvailable && props.unlockableDatabases.length !== 0 && (
                      <Button
                        color="inherit"
                        sx={{ height: 24, minWidth: 0, gap: '4px', py: 0, fontSize: sizeHandler.getInlineMenuFontSize(), whiteSpace: 'nowrap' }}
                        onClick={handleOpenUnlockDatabasesMenu}
                      >
                        {pendingUnlockDatabases.size ? <CircularProgress color="inherit" size={14} /> : <LockOpenIcon />}
                        {t('database-list-item.unlock')}
                      </Button>
                    )}
                    <IconButton sx={{ ml: 'auto' }} title={t('general.dismiss')} aria-label={t('general.dismiss')} onClick={handleOpenHideMenu}>
                      <CloseIcon />
                    </IconButton>
                  </>
                )}
              </Box>

              <HideInlineMenu
                url={props.url}
                anchorEl={closeButton}
                open={openHideMenu}
                onCloseMenu={handleHandleCloseHieMenu}
                setOpenHideMenu={setOpenHideMenu}
                hideInlineMenusForAWhile={props.hideInlineMenusForAWhile}
                notifyAction={props.notifyAction}
              />

              <UnlockDatabasesMenu
                unlockableDatabases={props.unlockableDatabases}
                unlockedDatabaseAvailable={props.unlockedDatabaseAvailable}
                pendingUnlockDatabases={pendingUnlockDatabases}
                handleUnlockDatabase={handleUnlockDatabase}
                url={props.url}
                anchorEl={unlockButton}
                setOpenMenu={(open) => {
                  setOpenUnlockDatabasesMenu(open);
                  if (!open) props.beforeOpenSubMenu(true, true);
                }}
                open={openUnlockDatabasesMenu}
                notifyAction={props.notifyAction}
              />
            </Box>
          )}
        </>
      )}
      <Snackbar open={popupVisible} autoHideDuration={1000} onClose={handleToastClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}>
        <Alert onClose={handleToastClose} severity="success" sx={{ width: '100%' }}>
          {toastMessage}
        </Alert>
      </Snackbar>
    </Paper>
  );
}
