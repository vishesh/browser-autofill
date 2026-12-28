import { Box, NativeSelect, Typography } from '@mui/material';
import React from 'react';
import browser from 'webextension-polyfill';
import { useTranslation } from 'react-i18next';
import SettingsPopupStyleTabPanel from './SettingsPopupStyleTabPanel';
import SettingsPopupGeneralTabPanel from './SettingsPopupGeneralTabPanel';
import SettingsPopupFillTabPanel from './SettingsPopupFillTabPanel';
import SettingsPopupInlineMenuTabPanel from './SettingsPopupInlineMenuTabPanel';

export default function SettingsPopupComponent() {
  const [t] = useTranslation('global');
  const [section, setSection] = React.useState(0);

  return (
    <Box sx={{ width: '20rem', bgcolor: 'background.paper' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: '8px', py: '4px', borderBottom: 1, borderColor: 'divider' }}>
        <Typography id="settings-section-label" component="label" htmlFor="settings-section" variant="body2">
          {t('settings-popup-component.title')}
        </Typography>
        <NativeSelect
          value={section}
          onChange={(event) => setSection(Number(event.target.value))}
          inputProps={{ id: 'settings-section' }}
          sx={{ flex: 1, minWidth: 0 }}
        >
          {[1, 2, 3, 4].map((index) => (
            <option key={index} value={index - 1}>
              {t(`settings-popup-component.title-tab${index}`)}
            </option>
          ))}
        </NativeSelect>
        <Typography variant="caption" color="text.secondary" title={t('general.version')}>
          {browser.runtime.getManifest().version}
        </Typography>
      </Box>
      <Box
        sx={{
          maxHeight: '22rem',
          overflowY: 'auto',
          overflowWrap: 'anywhere',
          '& .MuiFormControlLabel-root': { m: 0 },
          '& .MuiListItem-root': { minWidth: 0 },
        }}
      >
        <SettingsPopupGeneralTabPanel value={section} index={0} />
        <SettingsPopupFillTabPanel value={section} index={1} />
        <SettingsPopupInlineMenuTabPanel value={section} index={2} />
        <SettingsPopupStyleTabPanel value={section} index={3} />
      </Box>
    </Box>
  );
}
