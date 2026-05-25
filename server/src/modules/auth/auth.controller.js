const authService = require('./auth.service');

async function login(req, res) {
  const { email, password } = req.body;
  const user = await authService.login(email, password);

  return res.json({ user });
}

module.exports = {
  login,
};
