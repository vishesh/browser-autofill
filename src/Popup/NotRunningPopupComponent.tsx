import { Typography, Box, Stack, Button, Divider } from '@mui/material';
import React from 'react';
import { SensorsOff } from '@mui/icons-material';
import { NativeAppApi } from '../Messaging/NativeAppApi';
import { Utils } from '../Utils';
import { useTranslation } from 'react-i18next';

interface NotRunningPopupComponentProps {
  onRefresh: () => void;
}

function NotRunningPopupComponent({ onRefresh }: NotRunningPopupComponentProps) {
  const [t] = useTranslation('global');

  return (
    <Stack alignItems="center" spacing={1} sx={{ minWidth: 320, maxWidth: 400, p: 2 }}>
      <SensorsOff color="action" />
      <Typography variant="subtitle2">{t('not-running-popup-component.title')}</Typography>
      {Utils.isMacintosh() ? (
        <>
          <Button variant="outlined" onClick={() => onLaunch(onRefresh)}>{t('not-running-popup-component.launch-strongbox')}</Button>
          <Divider flexItem />
          <Box>
            <Typography variant="subtitle2">{t('not-running-popup-component.troubleshooting.title')}</Typography>
            {[1, 2, 3].map(step => (
              <Typography key={step} variant="body2" color="text.secondary">
                {t(`not-running-popup-component.troubleshooting.message${step}`)}
              </Typography>
            ))}
            <Typography variant="caption">{t('not-running-popup-component.troubleshooting.settings-path')}</Typography>
          </Box>
        </>
      ) : (
        <Typography variant="body2" color="text.secondary">{t('not-running-popup-component.message')}</Typography>
      )}
    </Stack>
  );
}

async function onLaunch(onRefresh: () => void) {
  await NativeAppApi.getInstance().launchStrongbox();
  onRefresh();
}

export default NotRunningPopupComponent;
