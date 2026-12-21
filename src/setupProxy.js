const { createProxyMiddleware } = module.require('http-proxy-middleware');

module.exports = function (app) {
  const backendUrl = process.env.REACT_APP_API_URL || 'http://localhost:3000';
  const { protocol, hostname } = new URL(backendUrl);
  const localHttp =
    protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  if (protocol !== 'https:' && !localHttp) {
    throw new Error('Use HTTPS for a remote development API.');
  }

  app.use(
    '/api',
    createProxyMiddleware({
      target: backendUrl,
      changeOrigin: true,
      secure: true,
      logLevel: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
    })
  );
};
