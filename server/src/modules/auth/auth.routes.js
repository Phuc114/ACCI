const express = require('express');

const authController = require('./auth.controller');
const asyncHandler = require('../../shared/utils/asyncHandler');

const router = express.Router();

router.post('/login', asyncHandler(authController.login));

module.exports = router;
