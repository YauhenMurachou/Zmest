import { NewMessagesCount } from 'src/api/api';
import { chatHistoryLimit } from 'src/api/chatApi';
import i18n from 'src/i18n';

import { Channel, getPermission, getPreferences } from './preferences';
import { playSound } from './sounds';

const chatPath = '/Chat';
const dialogPath = (id: number) => `/Dialogs/${id}`;

const viewing = () => {
  if (document.hidden || !document.hasFocus()) {
    return;
  }
  const hash = window.location.hash;
  const dialog = /^#\/dialogs\/(\d+)(?:[/?]|$)/i.exec(hash);
  if (dialog) {
    return dialogPath(Number(dialog[1]));
  }
  if (/^#\/chat(?:[/?]|$)/i.test(hash)) {
    return chatPath;
  }
};

// Hold a shared lock while reading. Background tabs can check it even if their
// socket or poll wins the race. The browser releases it if the tab disappears.
const trackConversation = (prefix: string) => {
  let release: (() => void) | undefined;
  const clear = () => {
    release?.();
    release = undefined;
  };
  const update = () => {
    clear();
    const path = viewing();
    if (path && navigator.locks) {
      const reading = new Promise<void>((resolve) => {
        release = resolve;
      });
      void navigator.locks
        .request(prefix + path, { mode: 'shared' }, () => reading)
        .catch(clear);
    }
  };
  const events = [
    'focus',
    'blur',
    'hashchange',
    'pageshow',
    'visibilitychange',
  ];
  events.forEach((event) => window.addEventListener(event, update));
  window.addEventListener('pagehide', clear);
  update();
  return () => {
    clear();
    events.forEach((event) => window.removeEventListener(event, update));
    window.removeEventListener('pagehide', clear);
  };
};

type Counts = Record<number, number>;
type Snapshot = { chat: number[]; dialogs: Counts };
type NotificationEvent =
  | { type: 'chat'; id: number }
  | { type: 'read'; id: number }
  | { type: 'counts'; items: NewMessagesCount[] };

const createSession = (userId: number) => {
  const key = `zmest:alerts:${userId}`;
  const stopTracking = trackConversation(key);
  const open = new Map<Channel, Notification>();
  let stopped = false;
  let initialized = false;
  let storageAvailable = true;
  let snapshot: Snapshot = { chat: [], dialogs: {} };

  const deliver = (channel: Channel, path: string) => {
    const { sound, browser } = getPreferences(userId)[channel];
    if (sound) {
      void playSound(channel);
    }
    if (!browser || getPermission() !== 'granted') {
      return;
    }
    // Never put senders or message bodies on a lock screen. Only play our
    // selected tone, independent of the operating system's notification sound.
    try {
      const title =
        channel === 'chat' ? 'chat.newMessage' : 'notifications.newPrivate';
      const notification = new Notification(i18n.t(title), {
        tag: `${key}:${channel}`,
        silent: true,
      });
      open.set(channel, notification);
      notification.onclick = () => {
        if (!stopped) {
          window.focus();
          window.location.hash = path;
        }
        notification.close();
      };
    } catch {
      // Some mobile browsers require a service worker to display notifications.
    }
  };

  const update = (
    event: NotificationEvent,
    active: (path: string) => boolean
  ) => {
    if (stopped) {
      return;
    }
    let raw: string | null = null;
    try {
      raw = storageAvailable ? localStorage.getItem(key) : null;
      const data = raw && JSON.parse(raw);
      if (
        Array.isArray(data?.chat) &&
        data.dialogs &&
        typeof data.dialogs === 'object'
      ) {
        snapshot = data;
      }
    } catch {
      // Keep deduplicating within this tab if storage is unavailable.
    }

    if (event.type === 'chat') {
      if (snapshot.chat.includes(event.id)) {
        return;
      }
      snapshot.chat = [...snapshot.chat.slice(1 - chatHistoryLimit), event.id];
      if (!active(chatPath)) {
        deliver('chat', chatPath);
      }
    } else if (event.type === 'read') {
      delete snapshot.dialogs[event.id];
    } else {
      const counts: Counts = {};
      const incoming: number[] = [];
      for (const { userId: peer, newMessages } of event.items) {
        if (
          !Number.isSafeInteger(peer) ||
          peer <= 0 ||
          peer === userId ||
          !Number.isSafeInteger(newMessages) ||
          newMessages <= 0
        ) {
          continue;
        }
        counts[peer] = newMessages;
        if (
          initialized &&
          newMessages > (snapshot.dialogs[peer] ?? 0) &&
          !active(dialogPath(peer))
        ) {
          incoming.push(peer);
        }
      }
      // The first successful snapshot is backlog, not a new arrival.
      initialized = true;
      snapshot.dialogs = counts;
      if (incoming.length) {
        deliver(
          'dialogs',
          incoming.length === 1 ? dialogPath(incoming[0]) : '/Dialogs'
        );
      }
    }
    try {
      const next = JSON.stringify(snapshot);
      if (storageAvailable && raw !== next) {
        localStorage.setItem(key, next);
      }
    } catch {
      // If storage is full, don't replay the last persisted snapshot every poll.
      storageAvailable = false;
    }
  };

  const receive = (event: NotificationEvent) => {
    const local = (path: string) => viewing() === path;
    if (!navigator.locks) {
      update(event, local);
      return;
    }
    // Serialize the read/compare/write across tabs, including silent events.
    void navigator.locks
      .request(key, async () => {
        const { held } = await navigator.locks.query();
        update(
          event,
          (path) =>
            local(path) ||
            Boolean(held?.some((lock) => lock.name === key + path))
        );
      })
      .catch(() => update(event, local));
  };

  return {
    receive,
    stop: () => {
      stopped = true;
      stopTracking();
      open.forEach((notification) => notification.close());
    },
  };
};

let session: ReturnType<typeof createSession> | undefined;

export const startNotifications = (userId: number) => {
  const current = createSession(userId);
  session = current;
  return () => {
    current.stop();
    if (session === current) {
      session = undefined;
    }
  };
};

export const receiveNotification = (event: NotificationEvent) =>
  session?.receive(event);
