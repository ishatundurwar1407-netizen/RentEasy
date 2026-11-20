const express = require('express');
const mongoose = require('mongoose');
const ApiResponse = require('../utils/apiResponse');

const router = express.Router();

/**
 * @route   GET /api/v1/health
 * @desc    System health-check endpoint
 * @access  Public
 */
router.get('/', (req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  const dbStatus = dbStateMap[mongoose.connection.readyState] || 'unknown';

  const healthData = {
    service: 'RentEasy API Server',
    status: 'healthy',
    version: '1.0.0',
    uptime: `${Math.floor(process.uptime())}s`,
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    database: {
      status: dbStatus,
      connected: mongoose.connection.readyState === 1
    },
    memoryUsage: {
      rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB`,
      heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`
    }
  };

  return ApiResponse.success(res, healthData, 'RentEasy API is fully operational');
});

module.exports = router;
