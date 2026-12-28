import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import session from 'express-session';
import cookieParser from 'cookie-parser';
import { loadUser } from './auth/middleware.js';
import { partnerRouter } from './partner/routes.js';
import { authRouter } from './web/auth-routes.js';
import { storefrontRouter } from './web/storefront-routes.js';
import { organizerRouter } from './web/organizer-routes.js';
import { money, statusLabel, formatDateTime, toDateTimeLocal } from './web/view-helpers.js';

const here = dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', join(here, 'views'));

  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(
    session({
      secret: process.env.SESSION_SECRET || 'catraca-dev-secret',
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax' },
    }),
  );

  app.get('/health', (_req, res) => res.json({ ok: true }));

  // API de parceiros (contrato fixo, JSON).
  app.use('/api/partner', partnerRouter);

  // Web: helpers disponiveis em todas as views.
  app.use((req, res, next) => {
    res.locals.user = null;
    res.locals.money = money;
    res.locals.statusLabel = statusLabel;
    res.locals.formatDateTime = formatDateTime;
    res.locals.toDateTimeLocal = toDateTimeLocal;
    next();
  });
  app.use(loadUser);
  app.use((req, res, next) => {
    res.locals.user = req.user;
    next();
  });

  app.use('/', authRouter);
  app.use('/', storefrontRouter);
  app.use('/organizer', organizerRouter);

  // Erro generico.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error('[app] unhandled error', err);
    if (res.headersSent) return;
    res.status(500).json({ error: 'internal_error' });
  });

  return app;
}
