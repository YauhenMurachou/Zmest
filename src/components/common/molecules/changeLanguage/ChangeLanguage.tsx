import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LanguageIcon from '@mui/icons-material/Language';
import { Button, Menu, MenuItem } from '@mui/material';
import { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';

import classes from './ChangeLanguage.module.css';

const ChangeLanguage: FC = () => {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage ?? 'en';

  return (
    <>
      <Button
        type="button"
        className={classes.language}
        onClick={(event) => setAnchor(event.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-label={t('header.choose') ?? ''}
      >
        <LanguageIcon fontSize="small" />
        <span>{language}</span>
        <ExpandMoreIcon fontSize="small" />
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
      >
        {['en', 'by'].map((code) => (
          <MenuItem
            key={code}
            selected={language === code}
            onClick={() => {
              void i18n.changeLanguage(code);
              setAnchor(null);
            }}
          >
            {t(code === 'en' ? 'header.english' : 'header.belarusian')}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};

export default ChangeLanguage;
