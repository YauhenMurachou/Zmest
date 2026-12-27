import { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import UnreadBadge from 'src/components/common/atoms/unreadBadge/UnreadBadge';
import { Dialog } from 'src/types';
import { getLocale } from 'src/utils/locale';

import styles from './DialogTitle.module.css';

type Props = {
  dialog: Pick<
    Dialog,
    | 'userId'
    | 'userName'
    | 'photos'
    | 'lastMessage'
    | 'lastMessageAddedAt'
    | 'newMessages'
  >;
  onSelect?: () => void;
};

const DialogTitle: FC<Props> = ({ dialog, onSelect }) => {
  const { t, i18n } = useTranslation();
  const {
    userId,
    userName,
    photos,
    lastMessage,
    lastMessageAddedAt,
    newMessages,
  } = dialog;
  const date = lastMessageAddedAt && new Date(lastMessageAddedAt);
  const locale = getLocale(i18n.resolvedLanguage);
  const today = new Date();
  const preview = lastMessage || (!onSelect && t('dialogs.empty'));
  return (
    <li>
      <NavLink
        className={styles.row}
        onClick={onSelect}
        activeClassName={styles.selected}
        to={`/Dialogs/${userId}`}
      >
        <ProfileAvatar
          className={styles.avatar}
          name={userName}
          photo={photos.small}
        />
        <span className={styles.name} data-only={!preview}>
          {userName}
        </span>
        {date && (
          <time dateTime={lastMessageAddedAt ?? undefined}>
            {date.toDateString() === today.toDateString()
              ? date.toLocaleTimeString(locale, {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                })
              : date.toLocaleDateString(locale, {
                  month: 'short',
                  day: 'numeric',
                })}
          </time>
        )}
        {preview && <span className={styles.preview}>{preview}</span>}
        <UnreadBadge className={styles.badge} count={newMessages} />
      </NavLink>
    </li>
  );
};

export default DialogTitle;
