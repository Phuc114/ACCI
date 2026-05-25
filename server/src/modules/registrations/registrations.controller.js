const registrationsService = require('./registrations.service');

async function listRegistrations(req, res) {
  const result = await registrationsService.listRegistrations(req.query);
  return res.json(result);
}

async function getRegistrationDetail(req, res) {
  const result = await registrationsService.getRegistrationDetail(req.params.registrationId);
  return res.json(result);
}

async function getRegistrationMeta(req, res) {
  const result = await registrationsService.getRegistrationMeta();
  return res.json(result);
}

async function createRegistration(req, res) {
  const result = await registrationsService.createRegistration(req.body);
  return res.status(201).json(result);
}

async function updateRegistration(req, res) {
  const result = await registrationsService.updateRegistration(req.params.registrationId, req.body);
  return res.json(result);
}

async function deleteRegistration(req, res) {
  const result = await registrationsService.deleteRegistration(req.params.registrationId);
  return res.json(result);
}

module.exports = {
  listRegistrations,
  getRegistrationDetail,
  getRegistrationMeta,
  createRegistration,
  updateRegistration,
  deleteRegistration,
};
