const express = require('express');
const asyncHandler = require('../../shared/utils/asyncHandler');
const dashboardController = require('./dashboard.controller');

const router = express.Router();

router.get('/dashboard/:role', asyncHandler(dashboardController.getDashboard));

module.exports = router;
