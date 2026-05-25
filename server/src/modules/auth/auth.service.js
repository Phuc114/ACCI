const authRepository = require('./auth.repository');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function login(email, password) {
  if (!email || !password) {
    throw createHttpError(400, 'Email va mat khau la bat buoc');
  }

  const user = await authRepository.findUserByCredentials(email, password);

  if (!user) {
    throw createHttpError(401, 'Sai tai khoan hoac mat khau');
  }

  return user;
}

module.exports = {
  login,
};
