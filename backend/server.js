require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const requestLogger = require('./middleware/requestLogger');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const hubRoutes = require('./routes/hubRoutes');
const parcelRoutes = require('./routes/parcelRoutes');

// Register event listeners once at server startup
require('./listeners/notificationListener');

const app = express();

// Middleware pipeline (order: requestLogger -> cors -> json -> routers -> 404 -> errorHandler)
app.use(requestLogger);
app.use(cors({ exposedHeaders: ['X-Cache'] }));
app.use(express.json());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/hubs', hubRoutes);
app.use('/api/v1/parcels', parcelRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  if (!process.env.MONGO_URI) {
    console.error('Error: MONGO_URI is not defined in .env');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error('Error: JWT_SECRET is not defined in .env');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected successfully');
    app.listen(PORT, () => {
      console.log(`SwiftParcel API server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
