import PersonAddAltRoundedIcon from '@mui/icons-material/PersonAddAltRounded';
import PersonRemoveOutlinedIcon from '@mui/icons-material/PersonRemoveOutlined';
import { Button, CircularProgress } from '@mui/material';
import { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';

import { AppDispatch, RootState } from 'src/redux/redux-store';
import {
  canChangeFollowStatus,
  followUsersThunkCreator,
  unfollowUsersThunkCreator,
} from 'src/redux/usersReducer';
import { UserType } from 'src/types';

import styles from './FollowButtons.module.css';

type Props = {
  user: UserType;
  onChange?: (followed: boolean) => void;
};

const FollowButtons: FC<Props> = ({ user, onChange }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch<AppDispatch>();
  const [failed, setFailed] = useState(false);
  const { id, followed } = user;
  const allowed = useSelector((state: RootState) =>
    canChangeFollowStatus(state, id)
  );
  const pending = useSelector((state: RootState) =>
    state.users.followingInProgressUsers.includes(id)
  );
  if (!allowed) {
    return null;
  }

  const change = async () => {
    setFailed(false);
    const action = followed
      ? unfollowUsersThunkCreator
      : followUsersThunkCreator;
    const updated = await dispatch(action(id));
    if (updated) {
      onChange?.(!followed);
    } else {
      setFailed(true);
    }
  };

  const Icon = followed ? PersonRemoveOutlinedIcon : PersonAddAltRoundedIcon;
  const label = t(followed ? 'users.unfollow' : 'users.follow') ?? '';
  return (
    <div className={styles.controls}>
      <Button
        type="button"
        variant={followed ? 'outlined' : 'contained'}
        disableElevation
        startIcon={
          pending ? <CircularProgress color="inherit" size={16} /> : <Icon />
        }
        className={followed ? styles.unfollow : styles.follow}
        aria-label={label}
        title={label}
        onClick={change}
        disabled={pending}
      >
        <span className={styles.label}>{label}</span>
      </Button>
      {failed && (
        <span className={styles.error} role="alert">
          {t('users.followFailed')}
        </span>
      )}
    </div>
  );
};

export default FollowButtons;
