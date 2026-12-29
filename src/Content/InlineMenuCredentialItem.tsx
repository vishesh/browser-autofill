import * as React from 'react';
import MenuItem from '@mui/material/MenuItem';
import { AutoFillCredential } from '../Messaging/Protocol/AutoFillCredential';
import { VpnKeyOutlined, MoreHoriz } from '@mui/icons-material';
import { Box, Button, CircularProgress, IconButton, Menu, Tooltip, Typography } from '@mui/material';
import { GetIconResponse } from '../Messaging/Protocol/GetIconResponse';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FontDownloadOutlinedIcon from '@mui/icons-material/FontDownloadOutlined';

import { Settings } from '../Settings/Settings';
import { useCustomStyle } from '../Contexts/CustomStyleContext';
import { useTranslation } from 'react-i18next';

interface InlineMenuCredentialItemProps {
  settings: Settings;
  credential: AutoFillCredential;
  handleCredentialClick: (credential: AutoFillCredential) => void;
  handleCopyUsername: (credential: AutoFillCredential, notifyAction?: boolean) => void;
  handleCopyPassword: (credential: AutoFillCredential, notifyAction?: boolean) => void;
  handleCopyTotp: (credential: AutoFillCredential, notifyAction?: boolean) => void;
  getIcon: (databaseId: string, nodeId: string) => Promise<GetIconResponse | null>;
  openDetails: (credential: AutoFillCredential) => void;
  handleOpenLargeTextView: (uuid: string) => void;
}

export function InlineMenuCredentialItem(props: InlineMenuCredentialItemProps): JSX.Element {
  const {
    settings, credential,
    handleCredentialClick,
    handleCopyUsername,
    handleCopyPassword,
    handleCopyTotp,
    handleOpenLargeTextView,
  } = props;
  const { sizeHandler } = useCustomStyle();
  const [icon, setIcon] = React.useState(credential.icon);
  const [loadingIcon, setLoadingIcon] = React.useState(true);
  const [t] = useTranslation('global');
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  React.useEffect(() => {
    let active = true;
    setIcon(credential.icon);
    setLoadingIcon(!credential.icon);
    if (!credential.icon) {
      props.getIcon(credential.databaseId, credential.uuid)
        .then(response => { if (active) setIcon(response?.icon ?? ''); })
        .catch(() => { /* Use the credential glyph if the icon is unavailable. */ })
        .finally(() => { if (active) setLoadingIcon(false); });
    }
    return () => { active = false; };
  }, [credential.databaseId, credential.uuid, credential.icon, props.getIcon]);

  React.useEffect(() => {
    setAnchorEl(null);
  }, [credential]);

  function getCurrentTotpCode(credential: AutoFillCredential, formatted = true): string {
    return AutoFillCredential.getCurrentTotpCode(credential, formatted);
  }

  const handleDetailsButtonClick = (event: any) => {
    props.openDetails(credential);
    event.stopPropagation();
    event.preventDefault();
  };

  const handleLargeTextView = (event: any) => {
    handleOpenLargeTextView(credential.uuid);
    event.stopPropagation();
    event.preventDefault();
  };

  const handleMoreButtonClick = (event: any) => {
    setAnchorEl(event.currentTarget);
    event.stopPropagation();
    event.preventDefault();
  };

  const onCopyUsername = (event: any) => {
    handleCopyUsername(credential);
    setAnchorEl(null);
    event.stopPropagation();
    event.preventDefault();
  };
  const onCopyPassword = (event: any) => {
    handleCopyPassword(credential);
    setAnchorEl(null);
    event.stopPropagation();
    event.preventDefault();
  };

  const onCopyTotp = (event: any) => {
    handleCopyTotp(credential);
    event.stopPropagation();
    event.preventDefault();
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <MenuItem
      key={credential.uuid}
      onClick={() => {
        handleCredentialClick(credential);
      }}
      sx={{ p: `2px ${sizeHandler.getInlineMenuMarginRight(settings)} 2px 6px` }}
    >
      <Box sx={{ display: 'flex', gap: '0px', flexDirection: 'row', alignItems: 'center', minWidth: 0, flexGrow: 1 }}>
        <Box sx={{ width: 16, flexShrink: 0, display: 'grid', placeItems: 'center' }}>
          {loadingIcon ? (
            <Box
              display="block"
              sx={{
                lineHeight: 0,
              }}
            >
              <CircularProgress color="inherit" size={16} />
            </Box>
          ) : icon ? (
            <Box
              component="img"
              display="block"
              sx={{
                height: 16,
                width: 16,
                objectFit: 'contain',
                borderRadius: '2px',
              }}
              alt="Icon"
              src={icon}
            />
          ) : (
            <Box
              display="block"
              sx={{
                lineHeight: 0,
              }}
            >
              <VpnKeyOutlined color="primary" sx={{ fontSize: 16 }} />
            </Box>
          )}
        </Box>
        <Box
          sx={{
            display: 'flex',
            gap: '0px',
            flexDirection: 'column',
            flexGrow: 1,
            minWidth: 0,
            ml: '6px',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: '0px',
              alignContent: 'center',
              alignItems: 'center',
            }}
          >
            <Typography
              sx={{
                pb: 0,
                mb: 0,
                textAlign: 'left',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                mr: '6px',
                textOverflow: 'ellipsis',
                lineHeight: 1.25,
              }}
              title={[credential.title, credential.databaseName].filter(Boolean).join(' · ')}
              variant="body2"
            >
              {credential.username || credential.title}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'row',
                gap: '1px',
                justifyItems: 'center',
                alignItems: 'center',
              }}
            >
              {credential.totp.length > 0 && (
                <Button size="small" color="inherit" sx={{ minWidth: 0, py: 0 }} onClick={onCopyTotp}>
                  <Typography
                    sx={{
                      pb: 0,
                      mb: 0,
                      textAlign: 'left',
                    }}
                    variant="caption"
                  >
                    {getCurrentTotpCode(credential)}
                  </Typography>
                </Button>
              )}
              <Box>
                <Tooltip title={t('inline-menu-credential-item.large-text-view')} placement="top" arrow>
                  <IconButton sx={{ m: 0, p: '4px', fontSize: sizeHandler.getLargeTextViewIconSize() }} onClick={handleLargeTextView}>
                    <FontDownloadOutlinedIcon fontSize="inherit" />
                  </IconButton>
                </Tooltip>
              </Box>
              <Menu
                id="basic-menu"
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                sx={{ zIndex: '2147483642', height: '200px' }}
                MenuListProps={{
                  'aria-labelledby': 'basic-button',
                  sx: { p: 0 },
                }}
                onClick={e => e.stopPropagation()}
              >
                <MenuItem onClick={onCopyUsername}>{t('inline-menu-credential-item.copy-username')}</MenuItem>
                <MenuItem onClick={onCopyPassword}>{t('inline-menu-credential-item.copy-password')}</MenuItem>
              </Menu>
              {settings.hideCredentialDetailsOnInlineMenu && (
                <IconButton size="small" onClick={handleMoreButtonClick}>
                  <MoreHoriz fontSize="small" />
                </IconButton>
              )}


            </Box>
          </Box>
        </Box>

        {!settings.hideCredentialDetailsOnInlineMenu && (
          <Box sx={{ height: '100%', position: 'absolute', right: 0 }}>
            <IconButton data-details-id={credential.uuid} aria-label={t('inline-menu-credential-item.view-details')} title={t('inline-menu-credential-item.view-details')} sx={{ borderRadius: 0, p: 0, m: 0, height: '100%' }} onClick={handleDetailsButtonClick}>
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </Box>
        )}
      </Box>
    </MenuItem>
  );
}
