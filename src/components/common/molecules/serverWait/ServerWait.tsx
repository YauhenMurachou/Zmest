import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import BigLogo from 'src/components/common/atoms/bigLogo/BigLogo';

import styles from './ServerWait.module.css';

const ServerWait: FC<{ fullPage?: boolean }> = ({ fullPage = false }) => {
  const { t } = useTranslation();
  const [delayed, setDelayed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDelayed(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!delayed && !fullPage) {
    return null;
  }

  return (
    <div className={fullPage ? styles.page : styles.inline} role="status">
      {fullPage && <BigLogo />}
      <div className={styles.progress} aria-hidden="true" />
      {delayed && (
        <div>
          <strong>{t('server.waking')}</strong>
          <p>{t('server.hint')}</p>
        </div>
      )}
    </div>
  );
};

export default ServerWait;
