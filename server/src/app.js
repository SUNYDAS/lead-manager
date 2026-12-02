const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');

const authRoutes = require('./routes/auth.routes');
const webhookRoutes = require('./routes/webhook.routes');
const clientRoutes = require('./routes/client.routes');
const userRoutes = require('./routes/user.routes');
const leadRoutes = require('./routes/lead.routes');
const notificationRoutes = require('./routes/notification.routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler.middleware');

function createApp() {
  const app = express();

  // Behind a tunnel or reverse proxy every request arrives from the proxy's own
  // address, which would make the IP-keyed rate limits above treat all callers
  // as one. Trust exactly one hop so req.ip is the real client, without
  // accepting a whole spoofed X-Forwarded-For chain.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
  app.use(express.json());
  // Several CF7 connector plugins post form-encoded rather than JSON, so the
  // webhook accepts both shapes instead of 400-ing on a valid submission.
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  // commit lets you confirm which deploy is live (Render sets RENDER_GIT_COMMIT).
  app.get('/health', (req, res) =>
    res.json({ status: 'ok', commit: (process.env.RENDER_GIT_COMMIT || 'local').slice(0, 7) })
  );

  // Authenticates by tenant API key, not by JWT — WordPress has no session to
  // present, so this sits outside the requireAuth-protected routes below.
  app.use('/api/v1/webhooks', webhookRoutes);

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/clients', clientRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/leads', leadRoutes);
  app.use('/api/v1/notifications', notificationRoutes);

  // In a single-service deploy (e.g. Render) Express also serves the built
  // React app, so the client's relative /api/v1 calls and the refresh cookie
  // stay same-origin. Skipped when the client hasn't been built (local dev
  // uses the Vite dev server and its /api proxy instead).
  const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(path.join(clientDist, 'index.html'))) {
    app.use(express.static(clientDist));
    app.get(/^\/(?!api\/|health$).*/, (req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
