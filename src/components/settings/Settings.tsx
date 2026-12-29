import { Alert, Button, CircularProgress } from '@mui/material';
import { FC, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect } from 'react-router-dom';

import ChangeAvatar from 'src/components/common/molecules/changeAvatar/ChangeAvatar';
import ProfileSummary from 'src/components/common/molecules/profileSummary/ProfileSummary';
import SettingsForm from 'src/components/common/organisms/settingsForm/SettingsForm';
import {
  editProfileThunkCreator,
  sendPhotoThunkCreator,
  setUserProfileThunkCreator,
} from 'src/redux/profilePageReducer';
import { AppDispatch, RootState } from 'src/redux/redux-store';

import classes from './Settings.module.css';

import layout from 'src/components/common/ProfileLayout.module.css';

import NotificationSettings from './NotificationSettings';

const Settings: FC = () => {
  const { userId, email, isAuth } = useSelector(
    (state: RootState) => state.auth
  );
  const profile = useSelector((state: RootState) => state.profilePage.profile);
  const dispatch = useDispatch<AppDispatch>();
  const { t } = useTranslation();
  const [loadFailed, setLoadFailed] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!isAuth || userId === null) {
      return;
    }
    setLoadFailed(false);
    try {
      await dispatch(setUserProfileThunkCreator(userId));
    } catch {
      setLoadFailed(true);
    }
  }, [dispatch, isAuth, userId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  if (!isAuth || userId === null) {
    return <Redirect to="/Login" />;
  }

  if (loadFailed) {
    return (
      <Alert
        severity="error"
        className={classes.message}
        action={
          <Button type="button" onClick={loadProfile}>
            {t('settings.retry')}
          </Button>
        }
      >
        {t('settings.loadFailed')}
      </Alert>
    );
  }

  if (profile?.userId !== userId) {
    return (
      <div className={classes.message}>
        <CircularProgress size={32} aria-label={t('settings.loading') ?? ''} />
      </div>
    );
  }

  const {
    fullName,
    aboutMe,
    lookingForAJob,
    lookingForAJobDescription,
    contacts,
    photos,
  } = profile;
  const photo = photos?.large || photos?.small;

  return (
    <main className={layout.page}>
      <SettingsForm
        key={userId}
        editProfile={{
          fullName,
          aboutMe,
          lookingForAJob,
          lookingForAJobDescription,
          contacts,
        }}
        onSubmit={(changes) => dispatch(editProfileThunkCreator(changes))}
      >
        <ProfileSummary
          profile={profile}
          linkToProfile
          actions={
            <ChangeAvatar
              isAvatar={Boolean(photo)}
              sendPhoto={(file) => dispatch(sendPhotoThunkCreator(file))}
            />
          }
        >
          <span className={classes.email}>{email}</span>
        </ProfileSummary>
        <NotificationSettings userId={userId} />
      </SettingsForm>
    </main>
  );
};

export default Settings;
