import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { Button, IconButton, Tooltip } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import SearchField from 'src/components/common/atoms/searchField/SearchField';

import styles from './DialogsHeader.module.css';

type Props = {
  search: string;
  onSearch: (value: string) => void;
  unread: boolean;
  onFilter: (unread: boolean) => void;
  onCompose: () => void;
  onRefresh: () => void;
  loading: boolean;
};

const DialogsHeader: FC<Props> = ({
  unread,
  onFilter,
  onCompose,
  onRefresh,
  loading,
  ...search
}) => {
  const { t } = useTranslation();
  return (
    <div className={styles.header}>
      <div className={styles.title}>
        <h1 id="dialogs-title">{t('navbar.dialogs')}</h1>
        <Tooltip title={t('dialogs.refresh') ?? ''}>
          <span>
            <IconButton
              type="button"
              aria-label={t('dialogs.refresh') ?? ''}
              onClick={onRefresh}
              disabled={loading}
            >
              <RefreshRoundedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title={t('dialogModal.newMessage') ?? ''}>
          <IconButton
            type="button"
            className={styles.compose}
            aria-label={t('dialogModal.newMessage') ?? ''}
            onClick={onCompose}
          >
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </div>
      <SearchField {...search} label={t('dialogs.search') ?? ''} />
      <div className={styles.filters}>
        <Button
          type="button"
          aria-pressed={!unread}
          onClick={() => onFilter(false)}
        >
          {t('dialogs.all')}
        </Button>
        <Button
          type="button"
          aria-pressed={unread}
          onClick={() => onFilter(true)}
        >
          {t('dialogs.unread')}
        </Button>
      </div>
    </div>
  );
};

export default DialogsHeader;
