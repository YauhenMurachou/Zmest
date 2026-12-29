import 'src/i18n';

import { checkPageStatus } from './checkNotification';

test('incoming chat never requests permission or includes message content or a remote icon', () => {
  const original = Object.getOwnPropertyDescriptor(window, 'Notification');
  const notification = Object.assign(jest.fn(), {
    requestPermission: jest.fn(),
    permission: 'default',
  });
  Object.defineProperty(window, 'Notification', {
    configurable: true,
    value: notification,
  });
  try {
    localStorage.setItem('isOffNotifications', 'false');
    checkPageStatus();
    expect(notification).not.toHaveBeenCalled();
    expect(notification.requestPermission).not.toHaveBeenCalled();
    notification.permission = 'granted';
    checkPageStatus();
    expect(notification).toHaveBeenCalledWith(expect.any(String), {
      silent: false,
      tag: 'zmest-chat',
    });
  } finally {
    localStorage.removeItem('isOffNotifications');
    if (original) {
      Object.defineProperty(window, 'Notification', original);
    } else {
      Reflect.deleteProperty(window, 'Notification');
    }
  }
});
