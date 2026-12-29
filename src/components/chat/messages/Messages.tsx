import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { Button, IconButton } from '@mui/material';
import { FC, memo, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';

import ProfileAvatar from 'src/components/common/atoms/profileAvatar/ProfileAvatar';
import { chatActions } from 'src/redux/chatReducer';
import { ChatMessage } from 'src/types';
import { convertDateInTime, formatMessageDay } from 'src/utils/date';

import room from '../ChatPage.module.css';
import styles from './Messages.module.css';

const groupInterval = 5 * 60 * 1000;

type RowProps = {
  item: ChatMessage;
  mine: boolean;
  continuation: boolean;
  showDay: boolean;
};

const Message = memo(({ item, mine, continuation, showDay }: RowProps) => {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const { id, userId, userName, photo, createdAt, message, hidden } = item;
  const profile = '/Profile/' + userId;
  return (
    <li className={room.speaker} data-tone={userId % 6}>
      {showDay && createdAt && (
        <div className={styles.day}>
          {formatMessageDay(
            createdAt,
            i18n.resolvedLanguage,
            t('dialogs.today')
          )}
        </div>
      )}
      <div className={styles.row} data-mine={mine} data-grouped={continuation}>
        {!mine && !continuation && (
          <Link to={profile} aria-label={userName} className={styles.portrait}>
            <ProfileAvatar
              name={userName}
              photo={photo}
              className={room.avatar}
            />
          </Link>
        )}
        <div className={styles.bubble} data-hidden={!!hidden}>
          {!mine && !continuation && (
            <Link to={profile} className={styles.author}>
              <bdi>{userName}</bdi>
            </Link>
          )}
          {hidden ? (
            <div className={styles.hidden}>
              {t('chat.hidden')}
              <button
                type="button"
                onClick={() => dispatch(chatActions.setHidden(id, false))}
              >
                {t('chat.restore')}
              </button>
            </div>
          ) : (
            <p dir="auto">{message}</p>
          )}
          {createdAt && (
            <time dateTime={createdAt}>
              {convertDateInTime(createdAt).slice(0, 5)}
            </time>
          )}
        </div>
        {!hidden && (
          <IconButton
            type="button"
            size="small"
            className={styles.hide}
            aria-label={t('chat.hide') ?? ''}
            title={t('chat.hide') ?? ''}
            onClick={() => dispatch(chatActions.setHidden(id, true))}
          >
            <VisibilityOffOutlinedIcon fontSize="small" />
          </IconButton>
        )}
      </div>
    </li>
  );
});

type Props = {
  messages: ChatMessage[];
  ownId: number;
  query: string;
};

export const Messages: FC<Props> = ({ messages, ownId, query }) => {
  const { t } = useTranslation();
  const visible = query
    ? messages.filter(
        (item) =>
          !item.hidden &&
          (item.message.toLowerCase().includes(query) ||
            item.userName.toLowerCase().includes(query))
      )
    : messages;
  const last = visible[visible.length - 1];
  const list = useRef<HTMLUListElement>(null);
  const pinned = useRef(true);
  const [away, setAway] = useState(false);

  const jump = () => {
    const element = list.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
    pinned.current = true;
    setAway(false);
  };

  useLayoutEffect(jump, [query]);

  useLayoutEffect(() => {
    if (pinned.current || (last?.userId === ownId && !query)) {
      jump();
    }
  }, [last?.id, last?.userId, ownId, query]);

  useLayoutEffect(() => {
    const element = list.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(() => {
      if (pinned.current) {
        jump();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.timeline}>
      <ul
        ref={list}
        aria-label={t('chat.title') ?? ''}
        aria-live="polite"
        aria-relevant="additions"
        className={styles.list}
        tabIndex={0}
        onScroll={({ currentTarget }) => {
          const { scrollHeight, scrollTop, clientHeight } = currentTarget;
          pinned.current = scrollHeight - scrollTop - clientHeight < 48;
          setAway(!pinned.current);
        }}
      >
        {!visible.length && (
          <li className={styles.noMatches}>{t('dialogs.noResults')}</li>
        )}
        {visible.map((item, index) => {
          const previous = visible[index - 1];
          const date = item.createdAt && new Date(item.createdAt);
          const before = previous?.createdAt && new Date(previous.createdAt);
          const showDay =
            !!date &&
            (!before || date.toDateString() !== before.toDateString());
          const continuation =
            !query &&
            !showDay &&
            previous?.userId === item.userId &&
            !!date &&
            !!before &&
            Math.abs(date.getTime() - before.getTime()) < groupInterval;
          return (
            <Message
              key={item.id}
              item={item}
              mine={item.userId === ownId}
              showDay={showDay}
              continuation={continuation}
            />
          );
        })}
      </ul>
      {away && (
        <Button
          type="button"
          className={styles.jump}
          onClick={jump}
          startIcon={<ArrowDownwardRoundedIcon />}
        >
          {t('chat.latest')}
        </Button>
      )}
    </div>
  );
};
