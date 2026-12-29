import * as React from 'react';
import Box from '@mui/material/Box';
import InputBase from '@mui/material/InputBase';
import SearchIcon from '@mui/icons-material/Search';
import debounce from 'lodash.debounce';
import { useTranslation } from 'react-i18next';
import { IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export enum SearchMode {
  Popup,
  InlineMenu,
}

interface SearchBarProps {
  handleSearchChange: (searchText: string) => Promise<void>;
  setLoading: (loading: boolean) => void;
  setSearching: (loading: boolean) => void;
  autofocus: boolean;
  searchMode: SearchMode;
  onDismissButon?: (text: string) => void; 
}

export default function SearchBar(props: SearchBarProps) {
  const [searchText, setSearchText] = React.useState('');
  const [t] = useTranslation('global');

  const debouncedSearch = React.useMemo(
    () => debounce((text: string, search: SearchBarProps['handleSearchChange']) => search(text), 300),
    []
  );

  React.useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    searchChange(event.target.value);
  };

  const searchChange = (text: string) => {
    setSearchText(text);
    props.setLoading(true);

    props.setSearching(Boolean(text.trim()));
    debouncedSearch(text, props.handleSearchChange);
  };

  const handleDismissClick = () => {
    searchChange(String());
    if (!searchText.trim() && props.onDismissButon) {
      props.onDismissButon(searchText.trim());
    }
  };

  return (
    <Box sx={{
      display: 'flex', flex: 1, minWidth: 0, alignItems: 'center', gap: '6px',
      mx: '5px', my: '3px', px: '7px', minHeight: 28, bgcolor: 'action.hover',
      color: 'action.active', borderRadius: 1,
      '&:focus-within': { outline: '1px solid', outlineColor: 'primary.main' },
    }}>
      <SearchIcon sx={{ fontSize: 16 }} />
      <InputBase
        placeholder={t('search-bar.place-holder')}
        sx={{ flex: 1, minWidth: 0, typography: 'body2', '& input': { py: '3px' }, '& input::placeholder': { color: 'text.secondary', opacity: 1 } }}
        inputProps={{ 'aria-label': t('general.search') }}
        onChange={handleSearchChange}
        value={searchText}
        autoFocus={props.autofocus}
      />
      {props.searchMode === SearchMode.InlineMenu && (
        <IconButton title={t('general.dismiss')} aria-label={t('general.dismiss')} onClick={handleDismissClick}>
          <CloseIcon sx={{ fontSize: 15 }} />
        </IconButton>
      )}
    </Box>
  );
}
