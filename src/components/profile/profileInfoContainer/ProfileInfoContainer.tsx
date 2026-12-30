import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Button } from '@mui/material';
import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { usersApi } from 'src/api/usersApi';
import FollowButtons from 'src/components/common/atoms/followButtons/FollowButtons';
import ChangeAvatar from 'src/components/common/molecules/changeAvatar/ChangeAvatar';
import DialogModalWrapper from 'src/components/common/molecules/dialogModalWrapper/DialogModalWrapper';
import ProfileSummary from 'src/components/common/molecules/profileSummary/ProfileSummary';
import ProfileStatus from 'src/components/common/molecules/profilleStatus/ProfileStatus';
import { ProfileType, SaveProfilePhoto, UserType } from 'src/types';

import classes from './ProfileInfoContainer.module.css';

type Props = {
  profile: ProfileType;
  status: string;
  isOwner: boolean;
  updateStatus: (status: string) => Promise<void>;
  sendPhoto: SaveProfilePhoto;
};

const ProfileInfoContainer: FC<Props> = ({
  profile,
  sendPhoto,
  isOwner,
  status,
  updateStatus,
}) => {
  const { t } = useTranslation();
  const [companion, setCompanion] = useState<UserType>();
  const [followed, setFollowed] = useState<boolean>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const { userId, fullName, photos } = profile;

  useEffect(() => {
    setFollowed(undefined);
    setFailed(false);
    if (isOwner || userId === null) {
      return;
    }
    let active = true;
    const loadFollow = async () => {
      try {
        const following = await usersApi.isFollowing(userId);
        if (active) {
          setFollowed(following);
        }
      } catch {
        if (active) {
          setFailed(true);
        }
      }
    };
    loadFollow();
    return () => {
      active = false;
    };
  }, [isOwner, userId, retry]);

  const user =
    userId !== null && followed !== undefined
      ? {
          id: userId,
          followed,
          name: fullName,
          photos: photos ?? { small: null, large: null },
        }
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
            <>
              {failed && (
                <Button
                  type="button"
                  onClick={() => setRetry((value) => value + 1)}
                >
                  {t('chat.retry')}
                </Button>
              )}
              {user && (
                <>
                  <FollowButtons user={user} onChange={setFollowed} />
                  {user.followed && (
                    <Button
                      type="button"
                      variant="contained"
                      onClick={() => setCompanion(user)}
                    >
                      {t('users.message')}
                    </Button>
                  )}
                </>
              )}
            </>
          )
        }
      >
        <ProfileStatus
          isOwner={isOwner}
          status={status}
          updateStatus={isOwner ? updateStatus : undefined}
        />
      </ProfileSummary>
      <DialogModalWrapper
        companion={companion}
        onClose={() => setCompanion(undefined)}
      />
    </>
  );
};

export default ProfileInfoContainer;
