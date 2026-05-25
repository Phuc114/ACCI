const dashboardService = require('./dashboard.service');

async function getDashboard(req, res) {
  const result = await dashboardService.getDashboardByRole(req.params.role, req.query);
  return res.json(result);
}

module.exports = {
  getDashboard,
};
