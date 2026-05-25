const { poolPromise, sql } = require('../../config/db');
const { AUTH_SOURCES } = require('./auth.constants');

async function findUserByCredentials(email, password) {
  const pool = await poolPromise;

  for (const source of AUTH_SOURCES) {
    const result = await pool
      .request()
      .input('email', sql.VarChar, email)
      .input('ma', sql.VarChar, password)
      .query(
        `SELECT * FROM ${source.table} WHERE Email = @email AND ${source.idColumn} = @ma`
      );

    if (result.recordset.length > 0) {
      const user = result.recordset[0];

      return {
        name: user.HoTen,
        role: source.role,
        maNV: user[source.idColumn],
        email: user.Email,
      };
    }
  }

  return null;
}

module.exports = {
  findUserByCredentials,
};
