import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { RootState } from 'src/redux/redux-store';

import classes from './HeaderLogin.module.css';

const HeaderLogin: FC = () => {
  const { isAuth, login, ownerAvatar, userId } = useSelector(
    (state: RootState) => state.auth
  );
  const { t } = useTranslation();

  if (!isAuth) {
    return <Link to="/login">{t('login.enter')}</Link>;
  }

  return (
    <Link
      to={`/Profile/${userId}`}
      className={classes.login}
      aria-label={t('navbar.profile') ?? ''}
    >
      <ProfileAvatar
        name={login ?? ''}
        photo={ownerAvatar}
        className={classes.avatar}
      />
      <span>{login}</span>
    </Link>
  );
};

export default HeaderLogin;
