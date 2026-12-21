import SendIcon from '@mui/icons-material/Send';
import TagFacesIcon from '@mui/icons-material/TagFaces';
import {
  Button,
  IconButton,
  InputAdornment,
  OutlinedInput,
} from '@mui/material';
import EmojiPicker, { EmojiClickData } from 'emoji-picker-react';
import { FC, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useClickOutside } from 'src/hooks/useClickOutside';
import { ChatStatus } from 'src/types';

import classes from './SendMessageForm.module.css';

type Props = {
  status?: ChatStatus;
  sendMessageChat?: (message: string) => Promise<void>;
  sendMessageDialog?: (newMessage: string) => void;
};

export const SendMessageForm: FC<Props> = ({
  status,
  sendMessageChat,
  sendMessageDialog,
}) => {
  const [message, setMessage] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const emojiRef = useRef<HTMLDivElement>(null);
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const { t } = useTranslation();

  const tooLong = sendMessageChat && message.trim().length > 2000;
  const disabled =
    sending || tooLong || (status && status !== 'ready') || !message.trim();

  const handleMessage = async () => {
    if (disabled) {
      return;
    }
    if (sendMessageChat) {
      setSending(true);
      setSendFailed(false);
      try {
        await sendMessageChat(message);
      } catch {
        setSendFailed(true);
        return;
      } finally {
        setSending(false);
      }
    }
    if (sendMessageDialog) {
      sendMessageDialog(message);
    }
    setMessage('');
  };

  const handleShowEmoji = () => {
    setShowEmoji((prevState) => !prevState);
  };
  const handleEmojiClick = (emojiData: EmojiClickData) => {
    setMessage(message + emojiData.emoji);
  };
  const handleClickOutside = () => setShowEmoji(false);
  useClickOutside(emojiRef, handleClickOutside);

  return (
    <div className={classes.addMessageForm}>
      <OutlinedInput
        placeholder={t('chat.enter') as string}
        multiline
        maxRows={4}
        value={message}
        readOnly={sending}
        onChange={(e) => {
          setMessage(e.currentTarget.value);
          setSendFailed(false);
        }}
        fullWidth
        onKeyDown={(e) => {
          if (sending) {
            return;
          }
          if (e.ctrlKey && e.key === 'Enter') {
            setMessage(`${message}\r\n`);
          } else if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleMessage();
          }
        }}
        autoFocus
        endAdornment={
          <InputAdornment position="end">
            <IconButton
              type="button"
              disabled={sending}
              onClick={handleShowEmoji}
              edge="end"
            >
              <TagFacesIcon />
            </IconButton>
          </InputAdornment>
        }
      />
      {showEmoji && !sending && (
        <div className={classes.emojiContainer} ref={emojiRef}>
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            autoFocusSearch={false}
          />
        </div>
      )}
      {tooLong && <div role="alert">{t('chat.tooLong')}</div>}
      {sendFailed && <div role="alert">{t('chat.sendFailed')}</div>}
      <Button
        type="button"
        onClick={handleMessage}
        disabled={disabled}
        variant="contained"
        endIcon={<SendIcon />}
      >
        {t('chat.send')}
      </Button>
    </div>
  );
};
