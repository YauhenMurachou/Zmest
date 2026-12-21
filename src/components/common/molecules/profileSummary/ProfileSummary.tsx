import { FC, ReactNode } from 'react';
import { Link } from 'react-router-dom';

import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { ProfileType } from 'src/types';

import classes from './ProfileSummary.module.css';

type Props = {
  profile: ProfileType;
  children: ReactNode;
  actions: ReactNode;
  linkToProfile?: boolean;
};

const ProfileSummary: FC<Props> = ({
  profile,
  children,
  actions,
  linkToProfile,
}) => {
  const { fullName, photos, userId } = profile;
  const identity = (
    <>
      <ProfileAvatar
        className={classes.avatar}
        name={fullName}
        photo={photos?.large || photos?.small}
      />
      <div className={classes.details}>
        {linkToProfile ? <strong>{fullName}</strong> : <h1>{fullName}</h1>}
        {children}
      </div>
    </>
  );

  return (
    <div className={classes.summary}>
      <div className={classes.cover} />
      <div className={classes.account}>
        {linkToProfile ? (
          <Link to={`/Profile/${userId}`} className={classes.identity}>
            {identity}
          </Link>
        ) : (
          <div className={classes.identity}>{identity}</div>
        )}
        <div className={classes.actions}>{actions}</div>
      </div>
    </div>
  );
};

export default ProfileSummary;
