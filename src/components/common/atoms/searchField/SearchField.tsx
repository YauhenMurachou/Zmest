import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { IconButton, InputBase } from '@mui/material';
import { FC, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import styles from './SearchField.module.css';

type Props = {
  search: string;
  onSearch: (value: string) => void;
  label: string;
  autoFocus?: boolean;
  onEscape?: () => void;
};

const SearchField: FC<Props> = ({
  search,
  onSearch,
  label,
  autoFocus,
  onEscape,
}) => {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={styles.search}>
      <SearchRoundedIcon fontSize="small" />
      <InputBase
        inputRef={input}
        fullWidth
        autoFocus={autoFocus}
        type="search"
        placeholder={label}
        inputProps={{ 'aria-label': label }}
        value={search}
        onKeyDown={(event) => {
          if (onEscape && event.key === 'Escape') {
            event.preventDefault();
            onEscape();
          }
        }}
        onChange={(event) => onSearch(event.target.value)}
      />
      {search && (
        <IconButton
          type="button"
          size="small"
          aria-label={t('dialogs.clear') ?? ''}
          onClick={() => {
            onSearch('');
            input.current?.focus();
          }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      )}
    </div>
  );
};

export default SearchField;
