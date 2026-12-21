import LogoutIcon from '@mui/icons-material/Logout';
import { IconButton, Tooltip } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';

import { logoutDataThunkCreator } from 'src/redux/authReducer';
import { RootState } from 'src/redux/redux-store';

const HeaderLogout: FC = () => {
  const dispatch = useDispatch();
  const isAuth = useSelector((state: RootState) => state.auth.isAuth);
  const { t } = useTranslation();

  if (!isAuth) {
    return null;
  }

  return (
    <Tooltip title={t('header.signout') ?? ''}>
      <IconButton
        component={Link}
        to="/login"
        aria-label={t('header.signout') ?? ''}
        onClick={() => dispatch(logoutDataThunkCreator())}
        sx={{ color: 'var(--text-muted)' }}
      >
        <LogoutIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
};

export default HeaderLogout;
