const express = require('express');
const cors = require('cors');

const authRoutes = require('./modules/auth/auth.routes');
const dashboardRoutes = require('./modules/dashboard/dashboard.routes');
const registrationsRoutes = require('./modules/registrations/registrations.routes');
const notFound = require('./shared/middleware/notFound');
const errorHandler = require('./shared/middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api', authRoutes);
app.use('/api', dashboardRoutes);
app.use('/api', registrationsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
