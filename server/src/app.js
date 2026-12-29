const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const ApiError = require('./utils/apiError');

const app = express();

// 1. Security & Header Middlewares
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// 2. CORS Setup
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3000'
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile, curl) or matching dev ports
      if (
        !origin || 
        allowedOrigins.includes(origin) || 
        origin.startsWith('http://localhost:') || 
        origin.startsWith('http://127.0.0.1:')
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);

// 3. Request Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// 4. Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 4b. Static Local Uploads (used when Firebase Storage keys are placeholders)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// 5. Root Welcome Route
app.get('/', (req, res) => {
  res.json({
    name: 'RentEasy API',
    tagline: 'Affordable student housing and local services in one place',
    version: '1.0.0',
    documentation: '/docs/PROJECT_SPEC.md',
    healthCheck: '/api/v1/health'
  });
});

// 6. API Routes (/api and /api/v1)
app.use('/api/v1', apiRoutes);
app.use('/api', apiRoutes);

// 7. 404 Route Catch-all
app.use('*', (req, res, next) => {
  next(new ApiError(404, `Endpoint ${req.originalUrl} not found on RentEasy API`));
});

// 8. Centralized Error Handler
app.use(errorHandler);

module.exports = app;
