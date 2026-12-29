import * as React from 'react';
import Typography from '@mui/material/Typography';
import { AutoFillCredential } from '../Messaging/Protocol/AutoFillCredential';
import Box from '@mui/system/Box';
import { VpnKeyOutlined } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { NativeAppApi } from '../Messaging/NativeAppApi';
import { useTranslation } from 'react-i18next';
import { BackgroundManager } from '../Background/BackgroundManager';
import StarIcon from '@mui/icons-material/Star';
import ContentPasteGoIcon from '@mui/icons-material/ContentPasteGo';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import browser from 'webextension-polyfill';

interface CredentialListItemProps {
  credential: AutoFillCredential;
  onClick: (credential: AutoFillCredential) => void;
  showActions: boolean;
}

export default function CredentialsListItem({ credential, onClick, showActions }: CredentialListItemProps) {
  const [icon, setIcon] = React.useState(credential.icon);
  const [t] = useTranslation('global');
  React.useEffect(() => {
    let active = true;
    setIcon(credential.icon);
    if (!credential.icon)
      NativeAppApi.getInstance()
        .getIcon(credential.databaseId, credential.uuid)
        .then((response) => {
          if (active) setIcon(response?.icon ?? '');
        }).catch(() => { /* Keep the fallback glyph. */ });
    return () => {
      active = false;
    };
  }, [credential.databaseId, credential.uuid, credential.icon]);

  const autofill = async (): Promise<void> => {
    const tab = await BackgroundManager.getCurrentTab();
    const url = tab ? tab.url : undefined;
    const tabId = tab?.id;

    if (!url || !tabId) {
      return;
    }

    await BackgroundManager.getInstance().fillWithCredential(tabId, credential);

    window.close();
  };

  const onRedirectUrl = async (url: string) => {
    await browser.tabs.create({ url: url });
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '2px',
        px: '5px',
        minHeight: 32,
        mx: '4px',
        borderRadius: '2px',
        '&:hover, &:focus-within': { bgcolor: 'action.hover' },
        '& svg': { fontSize: 16 },
      }}
    >
      <Box
        component="button"
        type="button"
        data-credential-id={credential.uuid}
        onClick={() => onClick(credential)}
        title={credential.username || credential.title}
        sx={{
          display: 'flex',
          flex: 1,
          minWidth: 0,
          alignItems: 'center',
          gap: '6px',
          p: '4px',
          border: 0,
          color: 'inherit',
          bgcolor: 'transparent',
          cursor: 'pointer',
          textAlign: 'start',
        }}
      >
        {icon ? (
          <Box component="img" src={icon} alt="" sx={{ width: 18, height: 18, objectFit: 'contain', borderRadius: '2px' }} />
        ) : (
          <VpnKeyOutlined color="primary" />
        )}
        <Typography component="span" noWrap variant="body2">
          {credential.username || credential.title}
        </Typography>
        {credential.favourite && <StarIcon color="action" />}
      </Box>
      {showActions && (
        <>
          {credential.url && (
            <IconButton title={t('general.launch-url')} aria-label={t('general.launch-url')} onClick={() => onRedirectUrl(credential.url)}>
              <OpenInNewIcon />
            </IconButton>
          )}
          <IconButton title={t('general.autofill')} aria-label={t('general.autofill')} onClick={autofill}>
            <ContentPasteGoIcon />
          </IconButton>
        </>
      )}
    </Box>
  );
}
