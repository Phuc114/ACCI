const sql = require('mssql');
const { dbConfig } = require('./env');

const poolPromise = new sql.ConnectionPool(dbConfig)
  .connect()
  .then((pool) => {
    console.log('Ket noi SQL Server thanh cong');
    return pool;
  })
  .catch((error) => {
    console.error('Ket noi SQL Server that bai:', error);
    throw error;
  });

module.exports = {
  sql,
  poolPromise,
};
