require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: [CLIENT_URL, 'http://localhost:5174', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Socket.io connection event
io.on('connection', (socket) => {
  console.log(`⚡ [Socket.io] Client connected: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`🔌 [Socket.io] Client disconnected: ${socket.id}`);
  });
});

// Attach io instance to app for use in controllers
app.set('io', io);

// Start server listening immediately, connect to DB asynchronously
const startServer = () => {
  server.listen(PORT, () => {
    console.log(`🚀 RentEasy API Server listening on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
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
