import { api, checkServerHealth } from './api';
import { clearSessionToken, saveSessionToken } from './sessionToken';

test('health checks omit session credentials and reject a hosting splash page', async () => {
  saveSessionToken('synthetic', true);
  const previous = api.defaults.adapter;
  const controller = new AbortController();
  const replies = ['<html>Starting up</html>', { status: 'ok' }];
  api.defaults.adapter = async (config) => {
    expect(config.url).toBe('/health');
    expect(config.baseURL).not.toMatch(/\/api$/);
    expect(config.headers?.Authorization).toBeUndefined();
    expect(config.withCredentials).toBe(false);
    expect(config.signal).toBe(controller.signal);
    return {
      data: replies.shift(),
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
  try {
    await expect(checkServerHealth(controller.signal)).rejects.toThrow(
      'Server is starting'
    );
    await expect(checkServerHealth(controller.signal)).resolves.toBe(true);
  } finally {
    api.defaults.adapter = previous;
    clearSessionToken();
  }
});
