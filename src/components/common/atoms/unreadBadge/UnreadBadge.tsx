import classNames from 'classnames';
import { FC } from 'react';
import { useTranslation } from 'react-i18next';

import styles from './UnreadBadge.module.css';

type Props = { count: number; className?: string };

const UnreadBadge: FC<Props> = ({ count, className }) => {
  const { t } = useTranslation();

  if (count <= 0) {
    return null;
  }

  return (
    <span
      className={classNames(styles.badge, className)}
      aria-label={t('dialogs.unreadCount', { count }) ?? ''}
    >
      {count}
    </span>
  );
};

export default UnreadBadge;
