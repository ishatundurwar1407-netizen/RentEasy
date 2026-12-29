const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const { sanitizeRequest } = require('./middleware/sanitize');
const { apiLimiter } = require('./middleware/rateLimiter');
const ApiError = require('./utils/apiError');

const app = express();

// Trust first reverse proxy (Nginx / ALB / CloudFront) for accurate rate-limiting IP
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// 1. Security & Header Middlewares
app.disable('x-powered-by');
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);

// 2. Strict CORS Setup
const buildAllowedOrigins = () => {
  const configured = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const defaults = [
    process.env.CLIENT_URL || 'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    'http://localhost:3000',
  ];

  if (process.env.NODE_ENV === 'production') {
    return Array.from(
      new Set(
        [process.env.CLIENT_URL, ...configured].filter(Boolean)
      )
    );
  }
  return Array.from(new Set([...defaults, ...configured]));
};

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  const allowedOrigins = buildAllowedOrigins();
  if (allowedOrigins.includes(origin)) return true;
  if (
    process.env.NODE_ENV !== 'production' &&
    (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:'))
  ) {
    return true;
  }
  return false;
};

app.use(
  cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// 3. Request Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// 4. Body Parsers (tight limits to reduce DoS risk)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 4a. NoSQL Injection, Prototype Pollution & XSS Sanitization
app.use(sanitizeRequest);

// 4b. Static Local Uploads with restrictive security headers
app.use(
  '/uploads',
  (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self'; style-src 'none'; script-src 'none'; sandbox"
    );
    next();
  },
  express.static(path.join(__dirname, '..', 'uploads'), {
    index: false,
    dotfiles: 'deny',
    maxAge: '1d',
  })
);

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

// 6. API Routes (/api and /api/v1) with global rate limiting
app.use('/api/v1', apiLimiter, apiRoutes);
app.use('/api', apiLimiter, apiRoutes);

// 7. 404 Route Catch-all
app.use('*', (req, res, next) => {
  next(new ApiError(404, `Endpoint ${req.originalUrl} not found on RentEasy API`));
});

// 8. Centralized Error Handler
app.use(errorHandler);

app.isOriginAllowed = isOriginAllowed;
module.exports = app;
