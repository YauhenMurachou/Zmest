const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  // Get backend URL from environment variable or use default
  // Note: In Create React App, environment variables must start with REACT_APP_
  const backendUrl = process.env.REACT_APP_API_URL || 'http://localhost:3000';

  const { protocol, hostname } = new URL(backendUrl);
  const localHttp = protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
  if (protocol !== 'https:' && !localHttp) {
    throw new Error('Use HTTPS for a remote development API.');
  }

  console.log('Proxy configured: /api →', backendUrl);

  app.use(
    ['/profile', '/users', '/follow', '/security'],
    createProxyMiddleware({
      target: backendUrl,
      changeOrigin: true,
      secure: true,
      logLevel: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
      onProxyReq: (proxyReq, req, res) => {
        if (process.env.NODE_ENV === 'development') {
          console.log(
            'Proxying:',
            req.method,
            req.url,
            '→',
            `${backendUrl}${req.url}`
          );
        }
      },
      onError: (err, req, res) => {
        console.error('Proxy error:', err.message);
        console.error('Make sure your backend is running at:', backendUrl);
      },
    })
  );

  // Proxy dialogs requests to backend (no /api prefix)
  app.use(
    '/dialogs',
    createProxyMiddleware({
      target: backendUrl,
      changeOrigin: true,
      secure: true,
      logLevel: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
      onProxyReq: (proxyReq, req, res) => {
        if (process.env.NODE_ENV === 'development') {
          console.log(
            'Proxying dialogs:',
            req.method,
            req.url,
            '→',
            `${backendUrl}${req.url}`
          );
        }
      },
      onError: (err, req, res) => {
        console.error('Proxy error:', err.message);
        console.error('Make sure your backend is running at:', backendUrl);
      },
    })
  );

  // Proxy API requests to backend
  app.use(
    '/api',
    createProxyMiddleware({
      target: backendUrl,
      changeOrigin: true,
      secure: true,
      logLevel: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
      onProxyReq: (proxyReq, req, res) => {
        // Log proxied requests in development
        if (process.env.NODE_ENV === 'development') {
          console.log(
            'Proxying:',
            req.method,
            req.url,
            '→',
            `${backendUrl}${req.url}`
          );
        }
      },
      onError: (err, req, res) => {
        console.error('Proxy error:', err.message);
        console.error('Make sure your backend is running at:', backendUrl);
      },
    })
  );

  // Proxy Samurai-compatible endpoints (profile, users, follow, security)
};
