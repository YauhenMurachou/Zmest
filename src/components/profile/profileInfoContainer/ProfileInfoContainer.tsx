import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Button } from '@mui/material';
import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import FollowButtons from 'src/components/common/atoms/followButtons/FollowButtons';
import ChangeAvatar from 'src/components/common/molecules/changeAvatar/ChangeAvatar';
import DialogModalWrapper from 'src/components/common/molecules/dialogModalWrapper/DialogModalWrapper';
import ProfileSummary from 'src/components/common/molecules/profileSummary/ProfileSummary';
import ProfileStatus from 'src/components/common/molecules/profilleStatus/ProfileStatus';
import { RootState } from 'src/redux/redux-store';
import {
  followUsersThunkCreator,
  getUsersThunkCreator,
  unfollowUsersThunkCreator,
} from 'src/redux/usersReducer';
import { ProfileType, SaveProfilePhoto } from 'src/types';

import classes from './ProfileInfoContainer.module.css';

type Props = {
  profile: ProfileType;
  status: string;
  isOwner: boolean;
  updateStatus: (status: string) => void;
  sendPhoto: SaveProfilePhoto;
};

const ProfileInfoContainer: FC<Props> = ({
  profile,
  sendPhoto,
  isOwner,
  status,
  updateStatus,
}) => {
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [isPopperOpen, setPopperOpen] = useState(false);
  const dispatch = useDispatch();
  const { t } = useTranslation();

  const followingInProgress = useSelector(
    (state: RootState) => state.users.followingInProgressUsers
  );

  const users = useSelector((state: RootState) => state.users.users);

  useEffect(() => {
    if (!isOwner && profile?.userId) {
      dispatch(getUsersThunkCreator(1, 30, profile.fullName));
    }
  }, [dispatch, isOwner, profile?.userId, profile?.fullName]);

  const handleDialogOpen = () => {
    setDialogOpen((prevState) => !prevState);
  };

  const user =
    users && profile?.userId
      ? users.find((user) => user.id === profile.userId)
      : undefined;

  return (
    <>
      <ProfileSummary
        profile={profile}
        actions={
          isOwner ? (
            <>
              <ChangeAvatar
                sendPhoto={sendPhoto}
                isAvatar={Boolean(
                  profile.photos?.large || profile.photos?.small
                )}
              />
              <Button
                variant="contained"
                disableElevation
                className={classes.edit}
                component={Link}
                to="/Settings"
                startIcon={<EditOutlinedIcon />}
              >
                {t('profile.edit')}
              </Button>
            </>
          ) : (
            user && (
              <>
                <FollowButtons
                  followingInProgress={followingInProgress}
                  unfollowUsers={(id) =>
                    dispatch(unfollowUsersThunkCreator(id))
                  }
                  followUsers={(id) => dispatch(followUsersThunkCreator(id))}
                  user={user}
                />
                {user.followed && (
                  <Button
                    type="button"
                    variant="contained"
                    onClick={handleDialogOpen}
                  >
                    {t('users.message')}
                  </Button>
                )}
              </>
            )
          )
        }
      >
        <ProfileStatus
          isOwner={isOwner}
          status={status}
          updateStatus={isOwner ? updateStatus : undefined}
        />
      </ProfileSummary>
      {!isOwner && user && (
        <DialogModalWrapper
          isDialogOpen={isDialogOpen}
          setPopperOpen={setPopperOpen}
          handleDialogOpen={handleDialogOpen}
          companion={user}
          isPopperOpen={isPopperOpen}
        />
      )}
    </>
  );
};

export default ProfileInfoContainer;
