const express = require('express');
const mongoose = require('mongoose');
const { User } = require('./models');
const { requireLogin, requireAdmin } = require('./middleware');

const { PORT = 3000, MONGO_URI, JWT_SECRET } = process.env;
if (!MONGO_URI || !JWT_SECRET) {
  console.error('MONGO_URI and JWT_SECRET must be set. Copy .env.example to .env first.');
  process.exit(1);
}

const app = express();
app.use(express.static('public'));
app.use(express.json());
app.use((req, res, next) => { req.body ??= {}; next(); });

app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', requireLogin, require('./routes/tasks'));
app.use('/api/users', requireLogin, requireAdmin, require('./routes/users'));
app.use('/api/weather', requireLogin, require('./routes/weather'));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// All errors end up here and are returned as JSON.
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'Email is already registered' });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.status && err.status < 500) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

async function start() {
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await User.init(); // make sure the unique email index exists
  app.listen(PORT, () => console.log(`Running at http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Could not start. Is MongoDB running?', err.message);
  process.exit(1);
});
