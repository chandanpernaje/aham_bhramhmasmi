import app, { ensureReady } from '../server/index.js';

export default async function handler(req, res) {
  try {
    await ensureReady();
    return app(req, res);
  } catch (error) {
    console.error('Vercel API handler initialization failed:', error);
    return res.status(500).json({ message: error?.message || 'Server initialization error' });
  }
}
