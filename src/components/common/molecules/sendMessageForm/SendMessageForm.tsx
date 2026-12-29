import InsertEmoticonRoundedIcon from '@mui/icons-material/InsertEmoticonRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import { IconButton, InputBase, Popover } from '@mui/material';
import axios from 'axios';
import EmojiPicker, { EmojiStyle } from 'emoji-picker-react';
import { FC, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { chatMessageLimit } from 'src/api/chatApi';
import { ChatStatus } from 'src/types';

import styles from './SendMessageForm.module.css';

type Send = (message: string) => Promise<void>;
type Props = {
  status?: ChatStatus;
  disabled?: boolean;
  onSend: Send;
};

export const SendMessageForm: FC<Props> = ({ status, disabled, onSend }) => {
  const { t } = useTranslation();
  const [message, setMessage] = useState('');
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const inFlight = useRef(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const limit = status ? chatMessageLimit : 5000;
  const body = message.trim();
  const tooLong = body.length > limit;
  const blocked =
    disabled || sending || tooLong || (status && status !== 'ready') || !body;

  const submit = async () => {
    if (blocked || inFlight.current) {
      return;
    }
    inFlight.current = true;
    setSending(true);
    setError(undefined);
    try {
      await onSend(body);
      setMessage('');
    } catch (reason) {
      const limited =
        status && axios.isAxiosError(reason) && reason.response?.status === 429;
      setError(limited ? 'chat.slowDown' : 'chat.sendFailed');
    } finally {
      inFlight.current = false;
      setSending(false);
      input.current?.focus();
    }
  };

  const update = (value: string) => {
    setMessage(value);
    setError(undefined);
  };

  const insert = (value: string) => {
    const field = input.current;
    if (!field) {
      return;
    }
    const { selectionStart, selectionEnd } = field;
    update(
      message.slice(0, selectionStart) + value + message.slice(selectionEnd)
    );
    setAnchor(null);
    requestAnimationFrame(() => {
      if (input.current === field) {
        field.focus();
        const cursor = selectionStart + value.length;
        field.setSelectionRange(cursor, cursor);
      }
    });
  };

  return (
    <div className={styles.form}>
      <div className={styles.row}>
        <div className={styles.field}>
          <InputBase
            inputRef={input}
            placeholder={t('chat.enter') ?? ''}
            inputProps={{ 'aria-label': t('chat.enter') ?? '' }}
            multiline
            maxRows={4}
            value={message}
            readOnly={sending}
            onChange={(event) => update(event.target.value)}
            fullWidth
            onKeyDown={(event) => {
              if (
                sending ||
                event.key !== 'Enter' ||
                event.nativeEvent.isComposing ||
                event.shiftKey
              ) {
                return;
              }
              event.preventDefault();
              if (event.ctrlKey) {
                insert('\n');
              } else {
                submit();
              }
            }}
          />
          <IconButton
            type="button"
            aria-label={t('dialogs.emoji') ?? ''}
            aria-expanded={Boolean(anchor)}
            disabled={sending}
            onClick={(event) => setAnchor(event.currentTarget)}
          >
            <InsertEmoticonRoundedIcon />
          </IconButton>
        </div>
        <IconButton
          className={styles.send}
          type="button"
          onClick={submit}
          disabled={blocked}
          aria-label={t('chat.send') ?? ''}
        >
          <SendRoundedIcon />
        </IconButton>
      </div>
      {anchor && (
        <Popover
          open
          anchorEl={anchor}
          onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <EmojiPicker
            onEmojiClick={({ emoji }) => insert(emoji)}
            autoFocusSearch={false}
            searchPlaceHolder={t('dialogs.searchEmoji') ?? ''}
            emojiStyle={EmojiStyle.NATIVE}
            previewConfig={{ showPreview: false }}
            width="min(340px, calc(100vw - 36px))"
            height="min(400px, 70dvh)"
          />
        </Popover>
      )}
      {tooLong && (
        <div role="alert">{t(status ? 'chat.tooLong' : 'dialogs.tooLong')}</div>
      )}
      {error && <div role="alert">{t(error)}</div>}
    </div>
  );
};
