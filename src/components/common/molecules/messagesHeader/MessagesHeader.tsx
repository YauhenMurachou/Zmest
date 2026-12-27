import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import { IconButton, Tooltip } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { Dialog } from 'src/types';

import styles from './MessagesHeader.module.css';

type Props = {
  userId: number;
  companion?: Pick<Dialog, 'userName' | 'photos'>;
  onRefresh: () => void;
  busy: boolean;
};

const MessagesHeader: FC<Props> = ({ userId, companion, onRefresh, busy }) => {
  const { t } = useTranslation();
  return (
    <header className={styles.header}>
      <IconButton
        component={Link}
        to="/Dialogs"
        aria-label={t('dialogs.back') ?? ''}
      >
        <ArrowBackRoundedIcon />
      </IconButton>
      <Link
        to={`/Profile/${userId}`}
        className={styles.profile}
        aria-label={companion?.userName}
      >
        {companion && (
          <ProfileAvatar
            className={styles.avatar}
            name={companion.userName}
            photo={companion.photos.small}
          />
        )}
        <span>{companion?.userName || t('dialogs.profile')}</span>
      </Link>
      {companion && (
        <Tooltip title={t('dialogs.refreshThread') ?? ''}>
          <span>
            <IconButton
              type="button"
              disabled={busy}
              aria-label={t('dialogs.refreshThread') ?? ''}
              onClick={onRefresh}
            >
              <RefreshRoundedIcon />
            </IconButton>
          </span>
        </Tooltip>
      )}
    </header>
  );
};

export default MessagesHeader;
