import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import { Button } from '@mui/material';
import { FC, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import FollowButtons from 'src/components/common/atoms/followButtons/FollowButtons';
import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { RootState } from 'src/redux/redux-store';
import { UserType } from 'src/types';

import styles from './UserItem.module.css';

type Props = {
  user: UserType;
  onMessage: (user: UserType) => void;
};

const UserItem: FC<Props> = memo(({ user, onMessage }) => {
  const { t } = useTranslation();
  const { id, photos, name, status, followed } = user;
  const mine = useSelector((state: RootState) => state.auth.userId === id);
  const label = t('users.message') ?? '';
  return (
    <li className={styles.row} data-color={id % 4}>
      <Link to={`/Profile/${id}`} className={styles.profile} aria-label={name}>
        <ProfileAvatar
          className={styles.avatar}
          name={name}
          photo={photos.small}
        />
        <div className={styles.details}>
          <div className={styles.identity}>
            <strong>{name}</strong>
            {mine && <span className={styles.you}>{t('users.you')}</span>}
          </div>
          <div className={styles.meta}>
            <span>ID {id}</span>
            {status && (
              <span className={styles.status} title={status}>
                {status}
              </span>
            )}
          </div>
        </div>
      </Link>
      {!mine && (
        <div className={styles.actions}>
          {followed && (
            <Button
              type="button"
              className={styles.message}
              aria-label={label}
              title={label}
              onClick={() => onMessage(user)}
              startIcon={<ChatBubbleOutlineRoundedIcon />}
            >
              <span className={styles.caption}>{label}</span>
            </Button>
          )}
          <FollowButtons user={user} />
        </div>
      )}
    </li>
  );
});

export default UserItem;
