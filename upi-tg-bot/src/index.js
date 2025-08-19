import 'dotenv/config';
import { createServer } from './server.js';
import { initBot } from './telegram/bot.js';

const port = process.env.PORT ? Number(process.env.PORT) : 3000;

const app = createServer();

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`HTTP server listening on port ${port}`);
});

// Initialize Telegram bot if token provided
initBot(app).catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Bot initialization failed:', error);
});

