import { Button } from '@mui/material';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import styles from './CorseError.module.css';

const CorseError: FC = () => {
  const { t } = useTranslation();

  return (
    <div className={styles.container}>
      <p className={styles.item} role="alert">
        {t('login.sessionError')}
      </p>
      <Button type="button" onClick={() => window.location.reload()}>
        {t('settings.retry')}
      </Button>
    </div>
  );
};

export default CorseError;
