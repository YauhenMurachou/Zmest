import { Alert, Button } from '@mui/material';
import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect, useParams } from 'react-router-dom';

import NotFound from 'src/components/not-found/NotFound';
import {
  sendPhotoThunkCreator,
  setUserProfileThunkCreator,
  updateStatusThunkCreator,
} from 'src/redux/profilePageReducer';
import { AppDispatch, RootState } from 'src/redux/redux-store';

import classes from './Profile.module.css';

import Profile from './Profile';

const ProfileContainer: FC = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch<AppDispatch>();
  const { userId: param } = useParams<{ userId?: string }>();
  const ownerId = useSelector((state: RootState) => state.auth.userId);
  const { profile } = useSelector((state: RootState) => state.profilePage);
  const [failedId, setFailedId] = useState<number>();
  const [retry, setRetry] = useState(0);
  const id = param === undefined ? ownerId : Number(param);
  const valid =
    id !== null &&
    Number.isSafeInteger(id) &&
    id > 0 &&
    (!param || /^\d+$/.test(param));

  useEffect(() => {
    if (!valid || ownerId === null) {
      return;
    }
    let active = true;
    setFailedId(undefined);
    dispatch(setUserProfileThunkCreator(id)).catch(() => {
      if (active) {
        setFailedId(id);
      }
    });
    return () => {
      active = false;
    };
  }, [dispatch, ownerId, id, valid, retry]);

  if (ownerId === null) {
    return <Redirect to="/login" />;
  }
  if (!valid) {
    return <NotFound />;
  }
  if (failedId === id) {
    return (
      <div className={classes.content}>
        <Alert
          severity="error"
          action={
            <Button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
            >
              {t('settings.retry')}
            </Button>
          }
        >
          {t('profile.loadFailed')}
        </Alert>
      </div>
    );
  }
  return (
    <Profile
      profile={profile?.userId === id ? profile : null}
      status={profile?.status ?? ''}
      isOwner={id === ownerId}
      updateStatus={(value) => dispatch(updateStatusThunkCreator(value))}
      sendPhoto={(file) => dispatch(sendPhotoThunkCreator(file))}
    />
  );
};

export default ProfileContainer;
