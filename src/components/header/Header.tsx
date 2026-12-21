import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import { IconButton } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import BigLogo from 'src/components/common/atoms/bigLogo/BigLogo';
import HeaderLogin from 'src/components/common/atoms/headerLogin/HeaderLogin';
import HeaderLogout from 'src/components/common/atoms/headerLogout/HeaderLogout';
import ChangeLanguage from 'src/components/common/molecules/changeLanguage/ChangeLanguage';

import classes from './Header.module.css';

const Header: FC<{ onOpenMenu?: () => void }> = ({ onOpenMenu }) => {
  const { t } = useTranslation();

  return (
    <header className={classes.header}>
      {onOpenMenu && (
        <IconButton
          type="button"
          edge="start"
          onClick={onOpenMenu}
          aria-label={t('navbar.open') ?? ''}
        >
          <MenuRoundedIcon />
        </IconButton>
      )}
      <Link to="/" className={classes.brand}>
        <BigLogo />
      </Link>
      <ChangeLanguage />
      <HeaderLogin />
      <HeaderLogout />
    </header>
  );
};

export default Header;
