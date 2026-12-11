const app = require('../server');
const { initializeDatabase } = require('../src/config/database');

let databaseReady;

module.exports = async function handler(req, res) {
  if (!databaseReady) {
    databaseReady = initializeDatabase();
  }

  try {
    await databaseReady;
    if (!/^\/api(?:\/|\?|$)/.test(req.url)) {
      req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
    }
    app(req, res);
  } catch (error) {
    databaseReady = null;
    console.error('Unable to initialize the attendance database.', error);
    res.status(503).json({ message: 'Database unavailable' });
  }
};