import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { IconButton } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { NavLink } from 'react-router-dom';

import { useTranslateData } from 'src/hooks/useTranslateData';
import { messagesListCleared } from 'src/redux/dialogsReducer';
import { RootState } from 'src/redux/redux-store';

import classes from './Navbar.module.css';

const Navbar: FC<{ onClose?: () => void }> = ({ onClose }) => {
  const dispatch = useDispatch();
  const { userId } = useSelector((state: RootState) => state.auth);
  const { navBarData } = useTranslateData();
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
      {navBarData.map(({ icon, path, text }) => (
        <NavLink
          key={path || 'profile'}
          to={path || `/Profile/${userId}`}
          activeClassName={classes.activeLink}
          className={classes.item}
          onClick={() => {
            if (path === '/Dialogs') {
              dispatch(messagesListCleared());
            }
            onClose?.();
          }}
        >
          {icon}
          {text}
        </NavLink>
      ))}
      <small className={classes.copyright}>
        Zmest © {new Date().getFullYear()}
      </small>
    </nav>
  );
};

export default Navbar;
