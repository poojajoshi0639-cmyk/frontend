const express = require('express');
const cors = require('cors');
const apiRoutes = require('./src/routes');
const { port, initializeDatabase } = require('./src/config/database');

const app = express();

const allowedOrigins = [
  'http://localhost:3000',
  'https://YOUR-FRONTEND-URL.vercel.app'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
app.use(express.json({ limit: '8mb' }));

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Attendance API is running',
    health: '/api/health'
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', services: ['attendance-api'] });
});

app.use('/api', apiRoutes);

async function startServer() {
  await initializeDatabase();

  app.listen(port, () => {
    console.log(`Attendance server running on port ${port}`);
  });
}

if (require.main === module) {
  startServer();
}

module.exports = app;
