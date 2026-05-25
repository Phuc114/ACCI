const express = require('express');
const asyncHandler = require('../../shared/utils/asyncHandler');
const registrationsController = require('./registrations.controller');

const router = express.Router();

router.get('/registrations/meta', asyncHandler(registrationsController.getRegistrationMeta));
router.get('/registrations', asyncHandler(registrationsController.listRegistrations));
router.get('/registrations/:registrationId', asyncHandler(registrationsController.getRegistrationDetail));
router.post('/registrations', asyncHandler(registrationsController.createRegistration));
router.put('/registrations/:registrationId', asyncHandler(registrationsController.updateRegistration));
router.delete('/registrations/:registrationId', asyncHandler(registrationsController.deleteRegistration));

module.exports = router;
