import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { IconButton } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { NavLink, useRouteMatch } from 'react-router-dom';

import UnreadBadge from 'src/components/common/atoms/unreadBadge/UnreadBadge';
import { useTranslateData } from 'src/hooks/useTranslateData';
import { RootState } from 'src/redux/redux-store';

import classes from './Navbar.module.css';

import { useUnreadCount } from './useUnreadCount';

const Navbar: FC<{ onClose?: () => void }> = ({ onClose }) => {
  const { userId } = useSelector((state: RootState) => state.auth);
  const friendsOpen = Boolean(useRouteMatch('/Friends'));
  const unreadMessages = useUnreadCount(userId, Boolean(onClose));
  const { navBarData } = useTranslateData(unreadMessages);
  const { t } = useTranslation();

  return (
    <nav className={classes.nav} aria-label={t('navbar.menu') ?? ''}>
      <div className={classes.heading}>
        {t('navbar.menu')}
        {onClose && (
          <IconButton
            type="button"
            onClick={onClose}
            aria-label={t('navbar.close') ?? ''}
          >
            <CloseRoundedIcon />
          </IconButton>
        )}
      </div>
      {navBarData.map(({ icon, path, text, unreadCount }) => (
        <NavLink
          key={path || 'profile'}
          to={path || `/Profile/${userId}`}
          isActive={(match) =>
            Boolean(match) || (path === '/Users' && friendsOpen)
          }
          activeClassName={classes.activeLink}
          className={classes.item}
          onClick={onClose}
        >
          {icon}
          {text}
          {unreadCount !== undefined && (
            <UnreadBadge className={classes.badge} count={unreadCount} />
          )}
        </NavLink>
      ))}
      <small className={classes.copyright}>
        Zmest © {new Date().getFullYear()}
      </small>
    </nav>
  );
};

export default Navbar;
