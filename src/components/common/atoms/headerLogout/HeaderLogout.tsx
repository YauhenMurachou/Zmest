import LogoutIcon from '@mui/icons-material/Logout';
import { IconButton, Tooltip } from '@mui/material';
import { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';

import { logoutDataThunkCreator } from 'src/redux/authReducer';
import { AppDispatch, RootState } from 'src/redux/redux-store';

const HeaderLogout: FC = () => {
  const isAuth = useSelector((state: RootState) => state.auth.isAuth);
  const { t } = useTranslation();
  const dispatch = useDispatch<AppDispatch>();
  const [pending, setPending] = useState(false);

  if (!isAuth) {
    return null;
  }

  return (
    <Tooltip title={t('header.signout') ?? ''}>
      <IconButton
        type="button"
        disabled={pending}
        aria-label={t('header.signout') ?? ''}
        onClick={async () => {
          setPending(true);
          await dispatch(logoutDataThunkCreator());
        }}
        sx={{ color: 'var(--text-muted)' }}
      >
        <LogoutIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
};

export default HeaderLogout;
