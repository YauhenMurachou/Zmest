import { Button } from '@mui/material';
import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Redirect } from 'react-router-dom';

import { ResultCodeEnum } from 'src/api/api';
import SettingsForm from 'src/components/common/organisms/settingsForm/SettingsForm';
import { authActions } from 'src/redux/authReducer';
import {
  editProfileThunkCreator,
  setUserProfileThunkCreator,
} from 'src/redux/profilePageReducer';
import { AppDispatch, RootState } from 'src/redux/redux-store';
import { EditProfileType } from 'src/types';

import classes from './Settings.module.css';

const Settings: FC = () => {
  const [editMode, setEditMode] = useState(false);
  const { userId, email, login, isAuth } = useSelector(
    (state: RootState) => state.auth
  );
  const profile = useSelector((state: RootState) => state.profilePage.profile);
  const dispatch = useDispatch<AppDispatch>();
  const { t } = useTranslation();

  useEffect(() => {
    if (userId !== null) {
      dispatch(setUserProfileThunkCreator(userId));
    }
  }, [dispatch, userId]);

  const handleProfileInfoEdit = async (formData: EditProfileType) => {
    const data = await dispatch(editProfileThunkCreator(formData));
    if (
      data.resultCode === ResultCodeEnum.Success &&
      formData.fullName !== login
    ) {
      dispatch(
        authActions.setUserDataActionCreator(
          userId,
          email,
          formData.fullName,
          true
        )
      );
    }
    return data;
  };

  const editProfile =
    profile && profile.userId === userId
      ? {
          fullName: profile.fullName,
          aboutMe: profile.aboutMe,
          lookingForAJob: profile.lookingForAJob,
          lookingForAJobDescription: profile.lookingForAJobDescription,
          contacts: profile.contacts,
        }
      : null;

  if (!isAuth) {
    return <Redirect to="/Login" />;
  }

  return (
    <div>
      {!editMode || !editProfile ? (
        <div className={classes.title}>
          <Button
            variant="contained"
            disabled={!editProfile}
            onClick={() => setEditMode(true)}
          >
            {t('settings.edit')}
          </Button>
        </div>
      ) : (
        <SettingsForm
          editProfile={editProfile}
          onSubmit={handleProfileInfoEdit}
          toggleEditMode={() => setEditMode(false)}
        />
      )}
    </div>
  );
};

export default Settings;
