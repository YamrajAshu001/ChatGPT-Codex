import { Telegraf, Markup } from 'telegraf';
import { v4 as uuidv4 } from 'uuid';
import { buildUpiUri } from '../upi/upi.js';
import QRCode from 'qrcode';
import { updateOrder } from '../server.js';

export async function initBot(app) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    // eslint-disable-next-line no-console
    console.warn('TELEGRAM_BOT_TOKEN not provided, bot disabled');
    return;
  }

  const merchantVpa = process.env.BHARATPE_VPA; // e.g. myshop@fbpe
  const merchantName = process.env.MERCHANT_NAME || 'Merchant';
  if (!merchantVpa) {
    // eslint-disable-next-line no-console
    console.warn('BHARATPE_VPA not configured; bot payments will not work');
  }

  const bot = new Telegraf(botToken);

  bot.start((ctx) => ctx.reply('Welcome! Send amount like: /pay 249.99 <note optional>'));

  bot.command('pay', async (ctx) => {
    try {
      const text = ctx.message.text || '';
      const parts = text.split(' ').slice(1);
      const amount = Number(parts[0]);
      const note = parts.slice(1).join(' ') || undefined;
      if (!amount || isNaN(amount)) {
        return ctx.reply('Invalid amount. Usage: /pay 249.99 optional-note');
      }
      if (!merchantVpa) {
        return ctx.reply('Merchant VPA not configured.');
      }

      const orderId = uuidv4();
      const upiUri = buildUpiUri({
        payeeVpa: merchantVpa,
        payeeName: merchantName,
        amount,
        transactionRef: orderId.replace(/-/g, ''),
        transactionNote: note || `ORDER-${orderId.slice(0, 8)}`,
      });

      const qr = await QRCode.toBuffer(upiUri);
      await ctx.replyWithPhoto({ source: qr }, { caption: `Pay INR ${amount}\nOrder: ${orderId}` });
      await ctx.reply(
        `UPI URI:\n${upiUri}\n\nAfter payment, send: /utr ${orderId} <your UTR>`
      );
    } catch (e) {
      await ctx.reply('Failed to create payment.');
    }
  });

  bot.command('utr', async (ctx) => {
    try {
      const parts = (ctx.message.text || '').split(' ').slice(1);
      const orderId = parts[0];
      const utr = parts[1];
      if (!orderId || !utr) {
        return ctx.reply('Usage: /utr <orderId> <utr>');
      }

      const updated = updateOrder(orderId, { status: 'success', utr });
      if (!updated) return ctx.reply('Order not found');
      return ctx.reply(`Payment recorded. Order ${orderId} marked success with UTR ${utr}`);
    } catch (e) {
      return ctx.reply('Failed to record UTR');
    }
  });

  // Optional: expose webhook endpoint for Telegram (requires HTTPS public URL)
  const telegramWebhookPath = process.env.TELEGRAM_WEBHOOK_PATH || null; // e.g. '/tg-webhook'
  const telegramWebhookUrl = process.env.TELEGRAM_WEBHOOK_URL || null; // e.g. 'https://yourdomain/tg-webhook'

  if (telegramWebhookPath && telegramWebhookUrl) {
    await bot.telegram.setWebhook(telegramWebhookUrl);
    app.use(bot.webhookCallback(telegramWebhookPath));
    // eslint-disable-next-line no-console
    console.log('Telegram bot running via webhook at path', telegramWebhookPath);
  } else {
    await bot.launch();
    // eslint-disable-next-line no-console
    console.log('Telegram bot launched with long polling');
  }

  // Enable graceful stop
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

