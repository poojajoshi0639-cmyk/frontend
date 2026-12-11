const express = require('express');
const cors = require('cors');
const apiRoutes = require('./src/routes');
const { port, initializeDatabase } = require('./src/config/database');

const app = express();

app.use(cors());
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
