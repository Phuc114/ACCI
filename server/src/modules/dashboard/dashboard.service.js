const dashboardRepository = require('./dashboard.repository');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function getDashboardByRole(role, query = {}) {
  switch (role) {
    case 'receptionist':
      return dashboardRepository.getReceptionistDashboard();
    case 'accountant':
      return dashboardRepository.getAccountantDashboard();
    case 'organizer':
      return dashboardRepository.getExamOrganizerDashboard();
    case 'data-entry':
      return dashboardRepository.getDataEntryDashboard();
    case 'proctor':
      return dashboardRepository.getProctorDashboard(query.maNV);
    default:
      throw createHttpError(404, 'Role dashboard khong ton tai');
  }
}

module.exports = {
  getDashboardByRole,
};
