import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import AccountantHomePage from './pages/AccountantHomePage';
import DataEntryHomePage from './pages/DataEntryHomePage';
import ExamOrganizerHomePage from './pages/ExamOrganizerHomePage';
import LoginPage from './pages/LoginPage';
import ProctorHomePage from './pages/ProctorHomePage';
import RegistrationCreatePage from './pages/RegistrationCreatePage';
import RegistrationDetailPage from './pages/RegistrationDetailPage';
import RegistrationEditPage from './pages/RegistrationEditPage';
import RegistrationListPage from './pages/RegistrationListPage';
import ReceptionistHomePage from './pages/ReceptionistHomePage';
import RegisterFormPage from './pages/RegisterFormPage';

function RoleHomePage() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const role = (user.role || '').toLowerCase();

  if (role.includes('coi')) {
    return <ProctorHomePage />;
  }

  if (role.includes('nhap')) {
    return <DataEntryHomePage />;
  }

  if (role.includes('to chuc')) {
    return <ExamOrganizerHomePage />;
  }

  if (role.includes('ke')) {
    return <AccountantHomePage />;
  }

  return <ReceptionistHomePage />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/home" element={<RoleHomePage />} />
        <Route path="/register" element={<RegistrationListPage />} />
        <Route path="/register/new" element={<RegistrationCreatePage />} />
        <Route path="/register/:registrationId" element={<RegistrationDetailPage />} />
        <Route path="/register/:registrationId/edit" element={<RegistrationEditPage />} />
        <Route path="/register-legacy" element={<RegisterFormPage />} />
      </Routes>
    </Router>
  );
}

export default App;
