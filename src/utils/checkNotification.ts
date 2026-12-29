import i18n from 'src/i18n';

// Receiving a message must never prompt for permission or put its contents
// on a lock screen. Respect the existing browser preference.
export const checkPageStatus = () => {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }
  try {
    if (localStorage.getItem('isOffNotifications') !== 'false') {
      return;
    }
    const notification = new Notification(i18n.t('chat.newMessage'), {
      tag: 'zmest-chat',
      silent: localStorage.getItem('isMuted') === 'true',
    });
    notification.onclick = () => {
      window.focus();
      window.location.hash = '/Chat';
      notification.close();
    };
  } catch {
    // Some mobile browsers expose Notification but require a service worker.
  }
};
