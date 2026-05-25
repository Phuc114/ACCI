const registrationsRepository = require('./registrations.repository');

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function formatPercent(value) {
  return `${Number(value || 0)}%`;
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u0111\u0110]/g, 'd')
    .toLowerCase()
    .trim();
}

function statusKey(value) {
  const normalized = normalizeText(value);

  if (normalized.includes('da thanh toan')) {
    return 'da-thanh-toan';
  }
  if (normalized.includes('cho phat hanh')) {
    return 'cho-phat-hanh';
  }
  if (normalized.includes('da huy')) {
    return 'da-huy';
  }
  if (normalized.includes('dang xu ly')) {
    return 'dang-xu-ly';
  }

  return 'cho-thanh-toan';
}

function normalizeCandidate(candidate, index, fallbackAddress) {
  return {
    candidateCode: candidate.candidateCode || `TS-${String(Date.now() + index).slice(-4)}`,
    name: candidate.name || '',
    birthday: candidate.birthday || '',
    gender: candidate.gender || 'Nam',
    phone: candidate.phone || '',
    email: candidate.email || '',
    address: candidate.address || fallbackAddress || '',
  };
}

async function listRegistrations(filters) {
  const items = await registrationsRepository.getRegistrations(filters);
  const registrations = await registrationsRepository.getRegistrations({});

  const summary = {
    total: String(registrations.length),
    choThanhToan: String(registrations.filter((item) => statusKey(item.status) === 'cho-thanh-toan').length),
    daThanhToan: String(registrations.filter((item) => statusKey(item.status) === 'da-thanh-toan').length),
    choPhatHanh: String(registrations.filter((item) => statusKey(item.status) === 'cho-phat-hanh').length),
    daHuy: String(registrations.filter((item) => statusKey(item.status) === 'da-huy').length),
  };

  return {
    items,
    summary,
  };
}

async function getRegistrationDetail(code) {
  const item = await registrationsRepository.getRegistrationByCode(code);

  if (!item) {
    throw createHttpError(404, 'Khong tim thay phieu dang ky');
  }

  return item;
}

async function getRegistrationMeta() {
  return registrationsRepository.getRegistrationMeta();
}

async function createRegistration(payload) {
  const meta = await registrationsRepository.getRegistrationMeta();
  const certificate = meta.certificates.find((item) => item.id === payload.certificateId);
  const schedule = meta.schedules.find((item) => item.id === payload.scheduleId);

  if (!payload.customerName || !payload.phone) {
    throw createHttpError(400, 'Thong tin khach hang la bat buoc');
  }

  if (!certificate) {
    throw createHttpError(400, 'Chung chi khong hop le');
  }

  if (!schedule) {
    throw createHttpError(400, 'Lich thi khong hop le');
  }

  const discount = Number(payload.discount || 0);
  const normalizedCompany = payload.customerType === 'Khach tu do'
    ? '\u004b\u0068\u00f4\u006e\u0067'
    : (payload.company || '\u0110\u01a1\u006e\u0020\u0076\u1ecb\u0020\u006d\u1edb\u0069');

  const registration = {
    ...payload,
    status: payload.status || '\u0043\u0068\u1edd\u0020\u0074\u0068\u0061\u006e\u0068\u0020\u0074\u006f\u00e1\u006e',
    createdByCode: payload.createdByCode || 'TN001',
    company: normalizedCompany,
    discount,
    discountLabel: formatPercent(discount),
    candidates: (payload.candidates || []).map((candidate, index) =>
      normalizeCandidate(candidate, index, payload.address)
    ),
    certificateId: certificate.id,
    scheduleId: schedule.id,
  };

  if (!registration.candidates.length) {
    registration.candidates = [normalizeCandidate({}, 0, payload.address)];
  }

  return registrationsRepository.createRegistration(registration);
}

async function updateRegistration(code, payload) {
  const current = await registrationsRepository.getRegistrationByCode(code);

  if (!current) {
    throw createHttpError(404, 'Khong tim thay phieu dang ky');
  }

  const meta = await registrationsRepository.getRegistrationMeta();
  const certificate = meta.certificates.find((item) => item.id === (payload.certificateId || current.certificateId));
  const requestedScheduleId = payload.scheduleId === ''
    ? null
    : (payload.scheduleId || current.scheduleId);
  const schedule = requestedScheduleId
    ? meta.schedules.find((item) => item.id === requestedScheduleId)
    : null;

  if (!certificate) {
    throw createHttpError(400, 'Chung chi khong hop le');
  }

  const updated = {
    customerName: payload.customerName || current.customerName,
    phone: payload.phone || current.phone,
    email: payload.email ?? current.email,
    address: payload.address ?? current.address,
    paymentMethod: payload.paymentMethod || current.paymentMethod,
    discount: Number(payload.discount ?? current.discount ?? 0),
    certificateId: certificate.id,
    scheduleId: schedule ? schedule.id : null,
    status: payload.status || current.status,
    note: payload.note ?? current.note,
  };

  return registrationsRepository.updateRegistration(code, updated);
}

async function deleteRegistration(code) {
  const current = await registrationsRepository.getRegistrationByCode(code);

  if (!current) {
    throw createHttpError(404, 'Khong tim thay phieu dang ky');
  }

  return registrationsRepository.deleteRegistration(code);
}

module.exports = {
  listRegistrations,
  getRegistrationDetail,
  getRegistrationMeta,
  createRegistration,
  updateRegistration,
  deleteRegistration,
};
