import { FC, memo } from 'react';
import { useTranslation } from 'react-i18next';

import { DialogMessage } from 'src/components/common/molecules/dialogMessage/DialogMessage';
import { MessageType } from 'src/types';
import { getLocale } from 'src/utils/locale';

import styles from './MessagesDay.module.css';

type Props = {
  messages: MessageType[];
  busy: boolean;
  onDelete: (id: number) => void;
};

export const MessagesDay: FC<Props> = memo(({ messages, busy, onDelete }) => {
  const { t, i18n } = useTranslation();
  const day = new Date(messages[0].addedAt);
  const title =
    day.toDateString() === new Date().toDateString()
      ? t('dialogs.today')
      : day.toLocaleDateString(getLocale(i18n.resolvedLanguage), {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        });
  return (
    <>
      <h3 className={styles.title}>{title}</h3>
      <ul className={styles.messages}>
        {messages.map((message) => (
          <DialogMessage
            key={message.id}
            message={message}
            busy={busy}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </>
  );
});
