import { createApp } from './app.js';
import { closePool } from './db/pool.js';

const port = Number(process.env.PORT) || 3000;
const app = createApp();

const server = app.listen(port, () => {
  console.log(`[server] Catraca ouvindo na porta ${port}`);
});

function shutdown() {
  server.close(() => {
    closePool()
      .catch(() => {})
      .finally(() => process.exit(0));
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
