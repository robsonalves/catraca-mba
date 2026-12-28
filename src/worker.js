import { closePool } from './db/pool.js';
import { processDueGatewayJobs } from './gateway/worker-loop.js';

const POLL_INTERVAL_MS = 500;
let running = true;

async function loop() {
  while (running) {
    try {
      await processDueGatewayJobs();
    } catch (err) {
      console.error('[worker] error processing gateway jobs', err);
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
}

function shutdown() {
  running = false;
  closePool()
    .catch(() => {})
    .finally(() => process.exit(0));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

console.log('[worker] gateway worker started');
loop();
