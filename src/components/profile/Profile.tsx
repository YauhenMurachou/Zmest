import { CircularProgress } from '@mui/material';
import { FC, memo } from 'react';
import { useTranslation } from 'react-i18next';

import ProfileInfo from 'src/components/common/organisms/profileInfo/ProfileInfo';
import ProfilePosts from 'src/components/profile/ProfilePosts';
import ProfileInfoContainer from 'src/components/profile/profileInfoContainer/ProfileInfoContainer';
import { ProfileType, SaveProfilePhoto } from 'src/types';

import classes from './Profile.module.css';

type Props = {
  profile: ProfileType | null;
  status: string;
  isOwner: boolean;
  updateStatus: (status: string) => Promise<void>;
  sendPhoto: SaveProfilePhoto;
};

const Profile: FC<Props> = memo(
  ({ profile, status, isOwner, updateStatus, sendPhoto }) => {
    const { t } = useTranslation();

    if (!profile) {
      return (
        <div className={classes.loading}>
          <CircularProgress size={32} aria-label={t('profile.loading') ?? ''} />
        </div>
      );
    }

    return (
      <main className={classes.content}>
        <ProfileInfoContainer
          key={profile.userId}
          profile={profile}
          status={status}
          isOwner={isOwner}
          updateStatus={updateStatus}
          sendPhoto={sendPhoto}
        />
        <div className={classes.columns}>
          <ProfileInfo profile={profile} />
          <ProfilePosts
            key={profile.userId}
            profile={profile}
            isOwner={isOwner}
          />
        </div>
      </main>
    );
  }
);

export default Profile;
