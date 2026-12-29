import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import { IconButton, Switch, Tooltip } from '@mui/material';
import { FC, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Channel,
  getPermission,
  getPreferences,
  setPreference,
} from 'src/notifications/preferences';
import { playSound } from 'src/notifications/sounds';

import styles from './NotificationSettings.module.css';

const channels = [
  {
    id: 'dialogs',
    title: 'notifications.private',
    Icon: ChatBubbleOutlineRoundedIcon,
  },
  { id: 'chat', title: 'chat.title', Icon: ForumOutlinedIcon },
] as const;

const NotificationSettings: FC<{ userId: number }> = ({ userId }) => {
  const { t } = useTranslation();
  const [values, setValues] = useState(() => getPreferences(userId));
  const [permission, setPermission] = useState(getPermission);
  const [requesting, setRequesting] = useState(false);
  const [notice, setNotice] = useState('');
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    const refresh = () => {
      setValues(getPreferences(userId));
      setPermission(getPermission());
    };
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [userId]);

  const change = async (
    channel: Channel,
    option: 'sound' | 'browser',
    enabled: boolean
  ) => {
    setNotice('');
    if (option === 'browser' && enabled) {
      let result = getPermission();
      if (result === 'default') {
        setRequesting(true);
        try {
          result = await Notification.requestPermission();
        } catch {
          setNotice('notifications.permissionError');
          return;
        } finally {
          setRequesting(false);
        }
      }
      setPermission(result);
      if (result !== 'granted') {
        if (result === 'default') {
          setNotice('notifications.permissionError');
        }
        return;
      }
    }
    setSaved(setPreference(userId, channel, option, enabled));
    setValues(getPreferences(userId));
  };

  const preview = async (channel: Channel) => {
    setNotice((await playSound(channel)) ? '' : 'notifications.soundError');
  };

  const blocked = permission === 'denied' || permission === 'unsupported';
  return (
    <section className={styles.panel} aria-labelledby="notification-title">
      <h2 id="notification-title">{t('notifications.title')}</h2>
      <p>
        {t(saved ? 'notifications.description' : 'notifications.temporary')}
      </p>
      <div className={styles.channels}>
        {channels.map(({ id, title, Icon }) => {
          const name = t(title);
          const previewLabel = t('notifications.preview', { name }) ?? '';
          return (
            <div key={id} role="group" aria-labelledby={`notifications-${id}`}>
              <div className={styles.heading}>
                <span>
                  <Icon fontSize="small" />
                </span>
                <h3 id={`notifications-${id}`}>{name}</h3>
                <Tooltip title={previewLabel}>
                  <IconButton
                    type="button"
                    aria-label={previewLabel}
                    onClick={() => preview(id)}
                  >
                    <VolumeUpOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </div>
              {(['sound', 'browser'] as const).map((option) => {
                const browser = option === 'browser';
                const label = t(`notifications.${option}`);
                return (
                  <label key={option}>
                    {label}
                    <Switch
                      edge="end"
                      checked={
                        values[id][option] &&
                        (!browser || permission === 'granted')
                      }
                      disabled={browser && (blocked || requesting)}
                      inputProps={{ 'aria-label': `${name} – ${label}` }}
                      onChange={(_, enabled) => change(id, option, enabled)}
                    />
                  </label>
                );
              })}
            </div>
          );
        })}
      </div>
      {blocked && <p>{t(`notifications.${permission}`)}</p>}
      {notice && <p role="status">{t(notice)}</p>}
    </section>
  );
};

export default NotificationSettings;
