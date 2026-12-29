require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocketManager } = require('./sockets/socketManager');

const PORT = process.env.PORT || 5005;
const HOST = process.env.HOST || '0.0.0.0';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io with same strict CORS rules as Express
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (app.isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by Socket.io CORS'));
    },
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Initialize Socket.io Manager (Rooms, Chat, Notifications, Presence)
initSocketManager(io);

// Attach io instance to app for use in controllers
app.set('io', io);

// Start server listening immediately, connect to DB asynchronously
const startServer = () => {
  server.listen(PORT, HOST, () => {
    console.log(`🚀 RentEasy API Server listening on http://${HOST}:${PORT} [${process.env.NODE_ENV || 'development'}]`);
    console.log(`🔗 Health Check: http://localhost:${PORT}/api/v1/health`);
    console.log(`📡 WebSocket ready on port ${PORT}`);
  });

  // Attempt database connection
  connectDB().catch((err) => {
    console.warn(`Database connection initial error: ${err.message}`);
  });
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`💥 Unhandled Rejection: ${err.message}`);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error(`💥 Uncaught Exception: ${err.message}`);
  process.exit(1);
});

startServer();

module.exports = { app, server, io };
