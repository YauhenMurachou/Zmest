import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import { Dialog, IconButton } from '@mui/material';
import { FC, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { ChatMessage } from 'src/types';

import styles from './ChatPage.module.css';

type Props = { messages: ChatMessage[]; ownId: number; compact: boolean };

const Speakers: FC<Props> = ({ messages, ownId, compact }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const authors = new Map<number, ChatMessage>();
  for (const message of messages) {
    authors.delete(message.userId);
    authors.set(message.userId, message);
  }
  const contents = (
    <>
      <div className={styles.speakersTitle}>
        <h2 id="speakers-title">{t('chat.speakers')}</h2>
        <span>{authors.size}</span>
        {compact && (
          <IconButton
            type="button"
            aria-label={t('dialogs.close') ?? ''}
            onClick={() => setOpen(false)}
          >
            <CloseRoundedIcon />
          </IconButton>
        )}
      </div>
      <ul className={styles.people}>
        {Array.from(authors.values())
          .reverse()
          .map(({ userId, userName, photo }) => (
            <li key={userId} className={styles.speaker} data-tone={userId % 6}>
              <Link to={'/Profile/' + userId} title={userName}>
                <ProfileAvatar
                  className={styles.avatar}
                  name={userName}
                  photo={photo}
                />
                <bdi>{userName}</bdi>
                {userId === ownId && <small>{t('users.you')}</small>}
                <ChevronRightRoundedIcon fontSize="small" />
              </Link>
            </li>
          ))}
      </ul>
    </>
  );

  if (!compact) {
    return (
      <aside className={styles.speakers} aria-labelledby="speakers-title">
        {contents}
      </aside>
    );
  }

  return (
    <>
      <IconButton
        type="button"
        aria-label={t('chat.speakers') ?? ''}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <PeopleOutlineRoundedIcon />
      </IconButton>
      <Dialog
        PaperProps={{ className: styles.dialog }}
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="speakers-title"
        maxWidth="xs"
        fullWidth
      >
        {contents}
      </Dialog>
    </>
  );
};

export default Speakers;
