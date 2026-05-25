const fs = require('fs/promises');
const path = require('path');
const { poolPromise, sql } = require('../../config/db');

const seedPath = path.join(__dirname, '../../../data/registrations.store.json');

let initializationPromise;

function toSqlDate(displayDate) {
  if (!displayDate) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(displayDate))) {
    return displayDate;
  }

  const [day, month, year] = String(displayDate).split('/');
  if (!day || !month || !year) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

function toDisplayDate(value) {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat('en-GB').format(new Date(value));
}

function toSqlTime(displayTime) {
  if (!displayTime) {
    return null;
  }

  const normalized = String(displayTime).slice(0, 5);
  return new Date(`1970-01-01T${normalized}:00`);
}

function toDisplayTime(value) {
  if (!value) {
    return '';
  }

  return String(value).slice(0, 5);
}

function parseDurationToMinutes(duration) {
  if (!duration) {
    return 0;
  }

  const normalized = String(duration).toLowerCase().replace(',', '.');
  if (normalized.endsWith('h')) {
    return Math.round(Number(normalized.replace('h', '')) * 60);
  }

  return Number(normalized) || 0;
}

function formatDuration(minutes) {
  if (!minutes) {
    return '';
  }

  const hours = minutes / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

function toCurrencyLabel(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} đ`;
}

function normalizeLooseText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function normalizeStatus(value) {
  const normalized = normalizeLooseText(value);

  if (!normalized) {
    return 'Chờ thanh toán';
  }
  if (normalized.includes('da thanh toan')) {
    return 'Đã thanh toán';
  }
  if (normalized.includes('cho phat hanh')) {
    return 'Chờ phát hành';
  }
  if (normalized.includes('da huy')) {
    return 'Đã hủy';
  }
  if (normalized.includes('dang xu ly')) {
    return 'Đang xử lý';
  }

  return 'Chờ thanh toán';
}

function normalizePaymentMethod(value) {
  const normalized = normalizeLooseText(value);
  if (normalized.includes('chuyen khoan')) {
    return 'Chuyển khoản';
  }

  return 'Tiền mặt';
}

function normalizeCompany(value) {
  const raw = String(value || '').trim();
  const normalized = normalizeLooseText(raw);

  if (!raw || raw === '—' || normalized === 'khong') {
    return 'Không';
  }

  return raw;
}

function getCustomerTypeFromCompany(company) {
  return normalizeCompany(company) === 'Không' ? 'Khach tu do' : 'Khach don vi';
}

function normalizeScheduleStatus(availableSeats) {
  if (availableSeats <= 0) {
    return 'Hết chỗ';
  }
  if (availableSeats === 1) {
    return 'Còn 1';
  }
  if (availableSeats <= 3) {
    return 'Gần đầy';
  }

  return `Còn ${availableSeats}`;
}

function normalizeAddress(value) {
  return String(value || '').trim();
}

async function readSeed() {
  const raw = await fs.readFile(seedPath, 'utf8');
  return JSON.parse(raw);
}

async function ensureInitialized() {
  if (!initializationPromise) {
    initializationPromise = initializeSchemaAndSeed();
  }

  return initializationPromise;
}

async function initializeSchemaAndSeed() {
  const pool = await poolPromise;
  await pool.request().query(`
    IF OBJECT_ID('LichThiChungChi', 'U') IS NULL
    BEGIN
      CREATE TABLE LichThiChungChi (
        MaLichThi VARCHAR(100) PRIMARY KEY,
        MaChungChi VARCHAR(100) NOT NULL,
        CONSTRAINT FK_LichThiChungChi_LichThi FOREIGN KEY (MaLichThi) REFERENCES LichThi(MaLichThi),
        CONSTRAINT FK_LichThiChungChi_ChungChi FOREIGN KEY (MaChungChi) REFERENCES ChungChi(MaChungChi)
      )
    END

    IF OBJECT_ID('ChiTietPhieuDangKy', 'U') IS NULL
    BEGIN
      CREATE TABLE ChiTietPhieuDangKy (
        MaPhieuDangKy VARCHAR(100) PRIMARY KEY,
        MaChungChi VARCHAR(100) NULL,
        MaLichThi VARCHAR(100) NULL,
        GhiChu NVARCHAR(500) NULL,
        CONSTRAINT FK_ChiTietPhieuDangKy_PhieuDangKy FOREIGN KEY (MaPhieuDangKy) REFERENCES PhieuDangKy(MaPhieuDangKy),
        CONSTRAINT FK_ChiTietPhieuDangKy_ChungChi FOREIGN KEY (MaChungChi) REFERENCES ChungChi(MaChungChi),
        CONSTRAINT FK_ChiTietPhieuDangKy_LichThi FOREIGN KEY (MaLichThi) REFERENCES LichThi(MaLichThi)
      )
    END

    IF OBJECT_ID('PhieuDangKyThiSinh', 'U') IS NULL
    BEGIN
      CREATE TABLE PhieuDangKyThiSinh (
        MaPhieuDangKy VARCHAR(100) NOT NULL,
        MaThiSinh VARCHAR(100) NOT NULL,
        PRIMARY KEY (MaPhieuDangKy, MaThiSinh),
        CONSTRAINT FK_PhieuDangKyThiSinh_PhieuDangKy FOREIGN KEY (MaPhieuDangKy) REFERENCES PhieuDangKy(MaPhieuDangKy),
        CONSTRAINT FK_PhieuDangKyThiSinh_ThiSinh FOREIGN KEY (MaThiSinh) REFERENCES ThiSinh(MaThiSinh)
      )
    END

    ALTER TABLE KhachHang ALTER COLUMN HoTen NVARCHAR(100);
    ALTER TABLE KhachHang ALTER COLUMN DiaChi NVARCHAR(255);
    ALTER TABLE KhachHang ALTER COLUMN DonVi NVARCHAR(100);

    ALTER TABLE ThiSinh ALTER COLUMN HoTen NVARCHAR(100);
    ALTER TABLE ThiSinh ALTER COLUMN DiaChi NVARCHAR(255);
    ALTER TABLE ThiSinh ALTER COLUMN GioiTinh NVARCHAR(10);

    ALTER TABLE PhieuDangKy ALTER COLUMN TrangThaiPhieu NVARCHAR(50);
    ALTER TABLE PhieuDangKy ALTER COLUMN PhuongThucThanhToan NVARCHAR(50);

    ALTER TABLE ChungChi ALTER COLUMN TenChungChi NVARCHAR(100);
  `);

  const seed = await readSeed();
  await ensureStaffSeed(pool);
  await ensureReferenceSeed(pool, seed);
  await ensureRegistrationSeed(pool, seed);
}

async function ensureStaffSeed(pool) {
  await pool.request().query(`
    IF NOT EXISTS (SELECT 1 FROM NVTiepNhan WHERE MaNVTiepNhan = 'TN001')
    BEGIN
      INSERT INTO NVTiepNhan (MaNVTiepNhan, HoTen, SoDienThoai, Email, NgaySinh, GioiTinh, DiaChi)
      VALUES ('TN001', N'Nguyễn Văn A', '0909123456', 'nguyen.a@accicenter.com', '1995-06-15', N'Nam', N'45 CMT8, Quận 10, TP.HCM')
    END

    IF NOT EXISTS (SELECT 1 FROM NVKeToan WHERE MaNVKeToan = 'KT001')
    BEGIN
      INSERT INTO NVKeToan (MaNVKeToan, HoTen, SoDienThoai, Email, NgaySinh, GioiTinh, DiaChi)
      VALUES ('KT001', N'Trần Thị B', '0911222333', 'tran.b@accicenter.com', '1990-03-22', N'Nữ', N'123 Nguyễn Văn Cừ, Quận 5, TP.HCM')
    END
  `);
}

async function ensureReferenceSeed(pool, seed) {
  const uniqueRooms = [...new Map(seed.schedules.map((item) => [item.room, item])).values()];

  for (const room of uniqueRooms) {
    const seats = Number(String(room.seats).split('/')[1] || 0);
    await pool
      .request()
      .input('room', sql.VarChar, room.room)
      .input('seats', sql.Int, seats)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM PhongThi WHERE MaPhongThi = @room)
        BEGIN
          INSERT INTO PhongThi (MaPhongThi, SoChoNgoi)
          VALUES (@room, @seats)
        END
      `);
  }

  for (const certificate of seed.certificates) {
    await pool
      .request()
      .input('id', sql.VarChar, certificate.id)
      .input('name', sql.NVarChar, certificate.name)
      .input('type', sql.NVarChar, certificate.name)
      .input('term', sql.Int, /\d+/.test(certificate.term) ? Number(certificate.term.match(/\d+/)[0]) : 0)
      .input('price', sql.Decimal(10, 2), certificate.price)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM ChungChi WHERE MaChungChi = @id)
        BEGIN
          INSERT INTO ChungChi (MaChungChi, TenChungChi, LoaiChungChi, MoTa, ThoiHan, Gia)
          VALUES (@id, @name, @type, NULL, @term, @price)
        END
      `);
  }

  for (const schedule of seed.schedules) {
    await pool
      .request()
      .input('id', sql.VarChar, schedule.id)
      .input('date', sql.Date, toSqlDate(schedule.date))
      .input('time', sql.Time, toSqlTime(schedule.time))
      .input('duration', sql.Int, parseDurationToMinutes(schedule.duration))
      .input('availableSeats', sql.Int, schedule.availableSeats)
      .input('room', sql.VarChar, schedule.room)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM LichThi WHERE MaLichThi = @id)
        BEGIN
          INSERT INTO LichThi (MaLichThi, NgayThi, GioThi, ThoiGianThi, SoChoTrong, PhongThi, GiamThi1, GiamThi2, NguoiTao)
          VALUES (@id, @date, @time, @duration, @availableSeats, @room, NULL, NULL, 'TN001')
        END
      `);

    await pool
      .request()
      .input('scheduleId', sql.VarChar, schedule.id)
      .input('certificateId', sql.VarChar, schedule.certificateId)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM LichThiChungChi WHERE MaLichThi = @scheduleId)
        BEGIN
          INSERT INTO LichThiChungChi (MaLichThi, MaChungChi)
          VALUES (@scheduleId, @certificateId)
        END
      `);
  }
}

async function ensureRegistrationSeed(pool, seed) {
  const countResult = await pool.request().query('SELECT COUNT(1) AS total FROM PhieuDangKy');
  if (countResult.recordset[0].total > 0) {
    return;
  }

  for (const registration of seed.registrations) {
    const normalizedRegistration = {
      ...registration,
      company: normalizeCompany(registration.company),
      status: normalizeStatus(registration.status),
      paymentMethod: normalizePaymentMethod(registration.paymentMethod),
      address: normalizeAddress(registration.address),
      candidates: (registration.candidates || []).map((candidate) => ({
        ...candidate,
        address: normalizeAddress(candidate.address),
      })),
    };

    await upsertCustomer(pool, normalizedRegistration);
    await insertCandidates(pool, normalizedRegistration);

    await pool
      .request()
      .input('code', sql.VarChar, normalizedRegistration.code)
      .input('date', sql.Date, toSqlDate(normalizedRegistration.date))
      .input('status', sql.NVarChar, normalizedRegistration.status)
      .input('paymentMethod', sql.NVarChar, normalizedRegistration.paymentMethod)
      .input('discount', sql.Decimal(5, 2), normalizedRegistration.discount)
      .input('customerCode', sql.VarChar, normalizedRegistration.customerCode)
      .input('waitingList', sql.VarChar, normalizedRegistration.waitingList === 'Chua co' ? null : normalizedRegistration.waitingList)
      .query(`
        INSERT INTO PhieuDangKy (
          MaPhieuDangKy, NgayDangKy, TrangThaiPhieu, PhuongThucThanhToan,
          MucGiamGia, MaThanhToan, MaKhachHang, MaDSChoPhatHanh, NguoiTao
        )
        VALUES (
          @code, @date, @status, @paymentMethod,
          @discount, NULL, @customerCode, @waitingList, 'TN001'
        )
      `);

    await pool
      .request()
      .input('code', sql.VarChar, normalizedRegistration.code)
      .input('certificateId', sql.VarChar, normalizedRegistration.certificateId || null)
      .input('scheduleId', sql.VarChar, normalizedRegistration.scheduleId || null)
      .input('note', sql.NVarChar, normalizedRegistration.note || null)
      .query(`
        INSERT INTO ChiTietPhieuDangKy (MaPhieuDangKy, MaChungChi, MaLichThi, GhiChu)
        VALUES (@code, @certificateId, @scheduleId, @note)
      `);

    for (const candidate of normalizedRegistration.candidates) {
      await pool
        .request()
        .input('code', sql.VarChar, normalizedRegistration.code)
        .input('candidateCode', sql.VarChar, candidate.candidateCode)
        .query(`
          INSERT INTO PhieuDangKyThiSinh (MaPhieuDangKy, MaThiSinh)
          VALUES (@code, @candidateCode)
        `);
    }
  }
}

async function upsertCustomer(pool, registration) {
  await pool
    .request()
    .input('customerCode', sql.VarChar, registration.customerCode)
    .input('name', sql.NVarChar, registration.customerName)
    .input('phone', sql.VarChar, registration.phone)
    .input('email', sql.VarChar, registration.email || null)
    .input('address', sql.NVarChar, normalizeAddress(registration.address) || null)
    .input('company', sql.NVarChar, normalizeCompany(registration.company))
    .query(`
      IF NOT EXISTS (SELECT 1 FROM KhachHang WHERE MaKhachHang = @customerCode)
      BEGIN
        INSERT INTO KhachHang (MaKhachHang, HoTen, SoDienThoai, Email, DiaChi, DonVi)
        VALUES (@customerCode, @name, @phone, @email, @address, @company)
      END
    `);
}

async function insertCandidates(pool, registration) {
  for (const candidate of registration.candidates || []) {
    await pool
      .request()
      .input('candidateCode', sql.VarChar, candidate.candidateCode)
      .input('name', sql.NVarChar, candidate.name)
      .input('phone', sql.VarChar, candidate.phone)
      .input('email', sql.VarChar, candidate.email || null)
      .input('birthday', sql.Date, toSqlDate(candidate.birthday))
      .input('gender', sql.NVarChar, candidate.gender || 'Nam')
      .input('address', sql.NVarChar, normalizeAddress(candidate.address) || null)
      .input('customerCode', sql.VarChar, registration.customerCode)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM ThiSinh WHERE MaThiSinh = @candidateCode)
        BEGIN
          INSERT INTO ThiSinh (MaThiSinh, HoTen, SoDienThoai, Email, NgaySinh, GioiTinh, DiaChi, MaKhachHang)
          VALUES (@candidateCode, @name, @phone, @email, @birthday, @gender, @address, @customerCode)
        END
      `);
  }
}

async function getRawRegistrations() {
  await ensureInitialized();
  const pool = await poolPromise;
  const result = await pool.request().query(`
    SELECT
      pd.MaPhieuDangKy AS code,
      pd.NgayDangKy AS dateValue,
      pd.TrangThaiPhieu AS status,
      tn.HoTen AS createdBy,
      kh.MaKhachHang AS customerCode,
      kh.HoTen AS customerName,
      kh.DonVi AS company,
      kh.SoDienThoai AS phone,
      COALESCE(kh.Email, '') AS email,
      kh.DiaChi AS address,
      pd.PhuongThucThanhToan AS paymentMethod,
      pd.MucGiamGia AS discount,
      hd.MaHoaDon AS invoiceCode,
      cc.MaChungChi AS certificateId,
      cc.TenChungChi AS certificateName,
      cc.ThoiHan AS certificateTerm,
      cc.Gia AS unitPrice,
      ct.MaLichThi AS scheduleId
    FROM PhieuDangKy pd
    INNER JOIN KhachHang kh ON kh.MaKhachHang = pd.MaKhachHang
    LEFT JOIN NVTiepNhan tn ON tn.MaNVTiepNhan = pd.NguoiTao
    LEFT JOIN ChiTietPhieuDangKy ct ON ct.MaPhieuDangKy = pd.MaPhieuDangKy
    LEFT JOIN ChungChi cc ON cc.MaChungChi = ct.MaChungChi
    LEFT JOIN HoaDonDangKy hddk ON hddk.MaPhieuDangKy = pd.MaPhieuDangKy
    LEFT JOIN HoaDon hd ON hd.MaHoaDon = hddk.MaHoaDon
    ORDER BY pd.NgayDangKy DESC, pd.MaPhieuDangKy DESC
  `);

  return result.recordset.map((item) => {
    const company = normalizeCompany(item.company);

    return {
      code: item.code,
      date: toDisplayDate(item.dateValue),
      status: normalizeStatus(item.status),
      createdBy: item.createdBy || 'TN001',
      customerCode: item.customerCode,
      customerName: item.customerName,
      company,
      phone: item.phone,
      email: item.email || '—',
      address: normalizeAddress(item.address),
      customerType: getCustomerTypeFromCompany(company),
      paymentMethod: normalizePaymentMethod(item.paymentMethod),
      discount: Number(item.discount || 0),
      discountLabel: `${Number(item.discount || 0)}%`,
      invoiceCode: item.invoiceCode || '—',
      certificateId: item.certificateId,
      certificateName: item.certificateName || 'Chưa có',
      duration: item.certificateTerm ? `${item.certificateTerm} năm` : '',
      unitPrice: Number(item.unitPrice || 0),
      unitPriceLabel: toCurrencyLabel(item.unitPrice),
      scheduleId: item.scheduleId,
    };
  });
}

async function getRegistrations(filters = {}) {
  const allItems = await getRawRegistrations();
  const keyword = String(filters.keyword || '').trim().toLowerCase();
  const wantedStatus = String(filters.status || '').trim();
  const wantedCustomerType = String(filters.customerType || '').trim();

  return allItems.filter((item) => {
    const matchesKeyword = !keyword || [
      item.code,
      item.customerName,
      item.phone,
      item.email,
      item.company,
    ].some((value) => String(value || '').toLowerCase().includes(keyword));

    const matchesStatus = !wantedStatus
      || wantedStatus === 'Tat ca trang thai'
      || normalizeLooseText(item.status) === normalizeLooseText(wantedStatus);

    const matchesCustomerType = !wantedCustomerType
      || wantedCustomerType === 'Tat ca loai KH'
      || item.customerType === wantedCustomerType;

    return matchesKeyword && matchesStatus && matchesCustomerType;
  });
}

async function getRegistrationByCode(code) {
  await ensureInitialized();
  const pool = await poolPromise;
  const result = await pool
    .request()
    .input('code', sql.VarChar, code)
    .query(`
      SELECT TOP 1
        pd.MaPhieuDangKy AS code,
        pd.NgayDangKy AS dateValue,
        pd.TrangThaiPhieu AS status,
        pd.PhuongThucThanhToan AS paymentMethod,
        pd.MucGiamGia AS discount,
        pd.MaDSChoPhatHanh AS waitingList,
        tn.HoTen AS createdBy,
        kh.MaKhachHang AS customerCode,
        kh.HoTen AS customerName,
        kh.DonVi AS company,
        kh.SoDienThoai AS phone,
        COALESCE(kh.Email, '') AS email,
        kh.DiaChi AS address,
        cc.MaChungChi AS certificateId,
        cc.TenChungChi AS certificateName,
        cc.ThoiHan AS certificateTerm,
        cc.Gia AS unitPrice,
        ct.MaLichThi AS scheduleId,
        ct.GhiChu AS note,
        hd.MaHoaDon AS invoiceCode,
        lt.NgayThi AS scheduleDate,
        CONVERT(VARCHAR(5), lt.GioThi, 108) AS scheduleTime,
        lt.PhongThi AS scheduleRoom,
        lt.ThoiGianThi AS scheduleDuration,
        lt.SoChoTrong AS availableSeats
      FROM PhieuDangKy pd
      INNER JOIN KhachHang kh ON kh.MaKhachHang = pd.MaKhachHang
      LEFT JOIN NVTiepNhan tn ON tn.MaNVTiepNhan = pd.NguoiTao
      LEFT JOIN ChiTietPhieuDangKy ct ON ct.MaPhieuDangKy = pd.MaPhieuDangKy
      LEFT JOIN ChungChi cc ON cc.MaChungChi = ct.MaChungChi
      LEFT JOIN LichThi lt ON lt.MaLichThi = ct.MaLichThi
      LEFT JOIN HoaDonDangKy hddk ON hddk.MaPhieuDangKy = pd.MaPhieuDangKy
      LEFT JOIN HoaDon hd ON hd.MaHoaDon = hddk.MaHoaDon
      WHERE pd.MaPhieuDangKy = @code
    `);

  if (!result.recordset.length) {
    return null;
  }

  const main = result.recordset[0];
  const company = normalizeCompany(main.company);

  const candidatesResult = await pool
    .request()
    .input('code', sql.VarChar, code)
    .query(`
      SELECT
        ts.MaThiSinh AS candidateCode,
        ts.HoTen AS name,
        ts.NgaySinh AS birthdayValue,
        ts.GioiTinh AS gender,
        ts.SoDienThoai AS phone,
        COALESCE(ts.Email, '') AS email,
        ts.DiaChi AS address
      FROM PhieuDangKyThiSinh pdkts
      INNER JOIN ThiSinh ts ON ts.MaThiSinh = pdkts.MaThiSinh
      WHERE pdkts.MaPhieuDangKy = @code
      ORDER BY ts.MaThiSinh
    `);

  const candidates = candidatesResult.recordset.map((candidate) => ({
    candidateCode: candidate.candidateCode,
    name: candidate.name,
    birthday: toDisplayDate(candidate.birthdayValue),
    gender: candidate.gender,
    phone: candidate.phone,
    email: candidate.email,
    address: normalizeAddress(candidate.address),
  }));

  const total = Number(main.unitPrice || 0) * Math.max(1, candidates.length);
  const afterDiscount = Math.round(total * (1 - Number(main.discount || 0) / 100));

  const hasSchedule = Boolean(main.scheduleId);
  const schedule = hasSchedule
    ? {
        id: main.scheduleId,
        date: toDisplayDate(main.scheduleDate),
        time: toDisplayTime(main.scheduleTime),
        room: main.scheduleRoom || '',
        duration: formatDuration(main.scheduleDuration),
        availableSeats: Number(main.availableSeats || 0),
      }
    : null;

  return {
    code: main.code,
    date: toDisplayDate(main.dateValue),
    createdAt: toDisplayDate(main.dateValue),
    status: normalizeStatus(main.status),
    paymentMethod: normalizePaymentMethod(main.paymentMethod),
    discount: `${Number(main.discount || 0)}%`,
    discountValue: Number(main.discount || 0),
    waitingList: main.waitingList || 'Chưa có',
    createdBy: main.createdBy || 'TN001',
    customerCode: main.customerCode,
    customerName: main.customerName,
    company,
    phone: main.phone,
    email: main.email,
    address: normalizeAddress(main.address),
    customerType: getCustomerTypeFromCompany(company) === 'Khach don vi' ? 'Khách đơn vị' : 'Khách tự do',
    customerTypeLabel: getCustomerTypeFromCompany(company) === 'Khach don vi' ? 'Khách hàng đơn vị' : 'Khách tự do',
    certificateId: main.certificateId,
    certificateName: main.certificateName || 'Chưa có',
    duration: main.certificateTerm ? `${main.certificateTerm} năm` : '',
    unitPrice: Number(main.unitPrice || 0),
    unitPriceLabel: toCurrencyLabel(main.unitPrice),
    examTicketCode: 'Chưa có',
    scheduleId: main.scheduleId,
    note: main.note || '',
    invoiceCode: main.invoiceCode || '—',
    total,
    totalLabel: toCurrencyLabel(total),
    afterDiscount,
    afterDiscountLabel: toCurrencyLabel(afterDiscount),
    candidates,
    schedule,
  };
}

async function getRegistrationMeta() {
  await ensureInitialized();
  const pool = await poolPromise;
  const [certificatesResult, schedulesResult] = await Promise.all([
    pool.request().query(`
      SELECT MaChungChi AS id, TenChungChi AS name, Gia AS price, ThoiHan AS term
      FROM ChungChi
      ORDER BY MaChungChi
    `),
    pool.request().query(`
      SELECT
        lt.MaLichThi AS id,
        lcc.MaChungChi AS certificateId,
        cc.TenChungChi AS certificateName,
        lt.NgayThi AS dateValue,
        CONVERT(VARCHAR(5), lt.GioThi, 108) AS timeValue,
        lt.ThoiGianThi AS durationMinutes,
        lt.SoChoTrong AS availableSeats,
        lt.PhongThi AS room,
        pt.SoChoNgoi AS totalSeats
      FROM LichThi lt
      INNER JOIN LichThiChungChi lcc ON lcc.MaLichThi = lt.MaLichThi
      INNER JOIN ChungChi cc ON cc.MaChungChi = lcc.MaChungChi
      LEFT JOIN PhongThi pt ON pt.MaPhongThi = lt.PhongThi
      ORDER BY lt.NgayThi, lt.GioThi
    `),
  ]);

  return {
    certificates: certificatesResult.recordset.map((item) => ({
      id: item.id,
      name: item.name,
      price: Number(item.price || 0),
      priceLabel: toCurrencyLabel(item.price),
      term: item.term ? `${item.term} năm` : '',
    })),
    schedules: schedulesResult.recordset.map((item) => {
      const totalSeats = Number(item.totalSeats || 0);
      const availableSeats = Number(item.availableSeats || 0);
      const bookedSeats = Math.max(totalSeats - availableSeats, 0);

      return {
        id: item.id,
        certificateId: item.certificateId,
        certificateName: item.certificateName,
        date: toDisplayDate(item.dateValue),
        time: toDisplayTime(item.timeValue),
        duration: formatDuration(item.durationMinutes),
        room: item.room,
        seats: `${bookedSeats}/${totalSeats}`,
        availableSeats,
        status: normalizeScheduleStatus(availableSeats),
      };
    }),
  };
}

async function getNextNumericSuffix(transaction, table, column, prefix) {
  const result = await new sql.Request(transaction).query(`
    SELECT ISNULL(MAX(TRY_CAST(SUBSTRING(${column}, ${prefix.length + 1}, 50) AS INT)), 0) AS maxValue
    FROM ${table}
    WHERE ${column} LIKE '${prefix}%'
  `);
  return Number(result.recordset[0]?.maxValue || 0);
}

function formatCode(prefix, numericValue, minLength = 3) {
  return `${prefix}${String(numericValue).padStart(minLength, '0')}`;
}

async function createRegistration(registration) {
  await ensureInitialized();
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const maxCustomer = await getNextNumericSuffix(transaction, 'KhachHang', 'MaKhachHang', 'KH');
    const maxRegistration = await getNextNumericSuffix(transaction, 'PhieuDangKy', 'MaPhieuDangKy', 'PDK');
    const maxCandidate = await getNextNumericSuffix(transaction, 'ThiSinh', 'MaThiSinh', 'TS');

    const customerCode = registration.customerCode || formatCode('KH', maxCustomer + 1);
    const registrationCode = registration.code || formatCode('PDK', maxRegistration + 1);

    let nextCandidateNumber = maxCandidate + 1;
    const candidateRows = (registration.candidates || []).map((candidate) => {
      const candidateCode = candidate.candidateCode || formatCode('TS', nextCandidateNumber);
      if (!candidate.candidateCode) {
        nextCandidateNumber += 1;
      }
      return {
        ...candidate,
        candidateCode,
      };
    });

    await new sql.Request(transaction)
      .input('customerCode', sql.VarChar, customerCode)
      .input('name', sql.NVarChar, registration.customerName)
      .input('phone', sql.VarChar, registration.phone)
      .input('email', sql.VarChar, registration.email || null)
      .input('address', sql.NVarChar, normalizeAddress(registration.address) || null)
      .input('company', sql.NVarChar, normalizeCompany(registration.company))
      .query(`
        INSERT INTO KhachHang (MaKhachHang, HoTen, SoDienThoai, Email, DiaChi, DonVi)
        VALUES (@customerCode, @name, @phone, @email, @address, @company)
      `);

    for (const candidate of candidateRows) {
      await new sql.Request(transaction)
        .input('candidateCode', sql.VarChar, candidate.candidateCode)
        .input('name', sql.NVarChar, candidate.name || registration.customerName)
        .input('phone', sql.VarChar, candidate.phone || registration.phone)
        .input('email', sql.VarChar, candidate.email || registration.email || null)
        .input('birthday', sql.Date, toSqlDate(candidate.birthday))
        .input('gender', sql.NVarChar, candidate.gender || 'Nam')
        .input('address', sql.NVarChar, normalizeAddress(candidate.address || registration.address) || null)
        .input('customerCode', sql.VarChar, customerCode)
        .query(`
          INSERT INTO ThiSinh (MaThiSinh, HoTen, SoDienThoai, Email, NgaySinh, GioiTinh, DiaChi, MaKhachHang)
          VALUES (@candidateCode, @name, @phone, @email, @birthday, @gender, @address, @customerCode)
        `);
    }

    await new sql.Request(transaction)
      .input('registrationCode', sql.VarChar, registrationCode)
      .input('date', sql.Date, registration.date ? toSqlDate(registration.date) : new Date())
      .input('status', sql.NVarChar, normalizeStatus(registration.status))
      .input('paymentMethod', sql.NVarChar, normalizePaymentMethod(registration.paymentMethod))
      .input('discount', sql.Decimal(5, 2), Number(registration.discount || 0))
      .input('customerCode', sql.VarChar, customerCode)
      .input('createdByCode', sql.VarChar, registration.createdByCode || 'TN001')
      .query(`
        INSERT INTO PhieuDangKy (
          MaPhieuDangKy, NgayDangKy, TrangThaiPhieu, PhuongThucThanhToan,
          MucGiamGia, MaThanhToan, MaKhachHang, MaDSChoPhatHanh, NguoiTao
        )
        VALUES (
          @registrationCode, @date, @status, @paymentMethod,
          @discount, NULL, @customerCode, NULL, @createdByCode
        )
      `);

    await new sql.Request(transaction)
      .input('registrationCode', sql.VarChar, registrationCode)
      .input('certificateId', sql.VarChar, registration.certificateId || null)
      .input('scheduleId', sql.VarChar, registration.scheduleId || null)
      .input('note', sql.NVarChar, registration.note || null)
      .query(`
        INSERT INTO ChiTietPhieuDangKy (MaPhieuDangKy, MaChungChi, MaLichThi, GhiChu)
        VALUES (@registrationCode, @certificateId, @scheduleId, @note)
      `);

    for (const candidate of candidateRows) {
      await new sql.Request(transaction)
        .input('registrationCode', sql.VarChar, registrationCode)
        .input('candidateCode', sql.VarChar, candidate.candidateCode)
        .query(`
          INSERT INTO PhieuDangKyThiSinh (MaPhieuDangKy, MaThiSinh)
          VALUES (@registrationCode, @candidateCode)
        `);
    }

    await transaction.commit();
    return getRegistrationByCode(registrationCode);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function updateRegistration(code, payload) {
  await ensureInitialized();
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const detail = await getRegistrationByCode(code);
    if (!detail) {
      return null;
    }

    await new sql.Request(transaction)
      .input('customerCode', sql.VarChar, detail.customerCode)
      .input('name', sql.NVarChar, payload.customerName || detail.customerName)
      .input('phone', sql.VarChar, payload.phone || detail.phone)
      .input('email', sql.VarChar, payload.email || null)
      .input('address', sql.NVarChar, normalizeAddress(payload.address || detail.address) || null)
      .query(`
        UPDATE KhachHang
        SET HoTen = @name, SoDienThoai = @phone, Email = @email, DiaChi = @address
        WHERE MaKhachHang = @customerCode
      `);

    await new sql.Request(transaction)
      .input('customerCode', sql.VarChar, detail.customerCode)
      .input('name', sql.NVarChar, payload.customerName || detail.customerName)
      .input('phone', sql.VarChar, payload.phone || detail.phone)
      .input('email', sql.VarChar, payload.email || null)
      .input('address', sql.NVarChar, normalizeAddress(payload.address || detail.address) || null)
      .query(`
        UPDATE ts
        SET ts.HoTen = @name, ts.SoDienThoai = @phone, ts.Email = @email, ts.DiaChi = @address
        FROM ThiSinh ts
        WHERE ts.MaKhachHang = @customerCode
      `);

    await new sql.Request(transaction)
      .input('code', sql.VarChar, code)
      .input('status', sql.NVarChar, normalizeStatus(payload.status || detail.status))
      .input('paymentMethod', sql.NVarChar, normalizePaymentMethod(payload.paymentMethod || detail.paymentMethod))
      .input('discount', sql.Decimal(5, 2), Number(payload.discount ?? detail.discountValue ?? 0))
      .query(`
        UPDATE PhieuDangKy
        SET TrangThaiPhieu = @status,
            PhuongThucThanhToan = @paymentMethod,
            MucGiamGia = @discount
        WHERE MaPhieuDangKy = @code
      `);

    await new sql.Request(transaction)
      .input('code', sql.VarChar, code)
      .input('certificateId', sql.VarChar, payload.certificateId || detail.certificateId || null)
      .input('scheduleId', sql.VarChar, payload.scheduleId ?? detail.scheduleId ?? null)
      .input('note', sql.NVarChar, payload.note || null)
      .query(`
        UPDATE ChiTietPhieuDangKy
        SET MaChungChi = @certificateId,
            MaLichThi = @scheduleId,
            GhiChu = @note
        WHERE MaPhieuDangKy = @code
      `);

    await transaction.commit();
    return getRegistrationByCode(code);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function deleteRegistration(code) {
  await ensureInitialized();
  const pool = await poolPromise;
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const existsResult = await new sql.Request(transaction)
      .input('code', sql.VarChar, code)
      .query('SELECT TOP 1 MaPhieuDangKy FROM PhieuDangKy WHERE MaPhieuDangKy = @code');

    if (!existsResult.recordset.length) {
      await transaction.rollback();
      return null;
    }

    await new sql.Request(transaction)
      .input('code', sql.VarChar, code)
      .query(`
        DECLARE @CustomerCode VARCHAR(100);
        DECLARE @DeletedHoaDon TABLE (MaHoaDon VARCHAR(100));
        DECLARE @DeletedThiSinh TABLE (MaThiSinh VARCHAR(100));

        SELECT @CustomerCode = MaKhachHang
        FROM PhieuDangKy
        WHERE MaPhieuDangKy = @code;

        INSERT INTO @DeletedThiSinh (MaThiSinh)
        SELECT MaThiSinh
        FROM PhieuDangKyThiSinh
        WHERE MaPhieuDangKy = @code;

        DELETE ss
        FROM SaiSotBaiThi ss
        INNER JOIN BaiThi bt ON bt.MaBaiThi = ss.MaBaiThi
        INNER JOIN PhieuDuThi pdt ON pdt.MaPhieuDuThi = bt.MaPhieuDuThi
        WHERE pdt.MaPhieuDangKy = @code;

        DELETE kq
        FROM KetQua kq
        INNER JOIN PhieuDuThi pdt ON pdt.MaPhieuDuThi = kq.MaPhieuDuThi
        WHERE pdt.MaPhieuDangKy = @code;

        DELETE pgh
        FROM PhieuGiaHan pgh
        INNER JOIN PhieuDangKyGiaHan pdkgh ON pdkgh.MaPhieuDKGiaHan = pgh.MaPhieuDKGiaHan
        INNER JOIN PhieuDuThi pdt ON pdt.MaPhieuDuThi = pdkgh.MaPhieuDuThi
        WHERE pdt.MaPhieuDangKy = @code;

        DELETE hdgh
        FROM HoaDonGiaHan hdgh
        INNER JOIN PhieuDangKyGiaHan pdkgh ON pdkgh.MaPhieuDKGiaHan = hdgh.MaPhieuDKGiaHan
        INNER JOIN PhieuDuThi pdt ON pdt.MaPhieuDuThi = pdkgh.MaPhieuDuThi
        WHERE pdt.MaPhieuDangKy = @code;

        DELETE pdkgh
        FROM PhieuDangKyGiaHan pdkgh
        INNER JOIN PhieuDuThi pdt ON pdt.MaPhieuDuThi = pdkgh.MaPhieuDuThi
        WHERE pdt.MaPhieuDangKy = @code;

        DELETE bt
        FROM BaiThi bt
        INNER JOIN PhieuDuThi pdt ON pdt.MaPhieuDuThi = bt.MaPhieuDuThi
        WHERE pdt.MaPhieuDangKy = @code;

        DELETE pdt
        FROM PhieuDuThi pdt
        WHERE pdt.MaPhieuDangKy = @code;

        DELETE FROM HoaDonDangKy
        OUTPUT deleted.MaHoaDon INTO @DeletedHoaDon (MaHoaDon)
        WHERE MaPhieuDangKy = @code;

        DELETE FROM ChiTietPhieuDangKy
        WHERE MaPhieuDangKy = @code;

        DELETE FROM PhieuDangKyThiSinh
        WHERE MaPhieuDangKy = @code;

        DELETE FROM PhieuDangKy
        WHERE MaPhieuDangKy = @code;

        DELETE hd
        FROM HoaDon hd
        INNER JOIN @DeletedHoaDon d ON d.MaHoaDon = hd.MaHoaDon
        WHERE NOT EXISTS (SELECT 1 FROM HoaDonDangKy hdk WHERE hdk.MaHoaDon = hd.MaHoaDon)
          AND NOT EXISTS (SELECT 1 FROM HoaDonGiaHan hdgh WHERE hdgh.MaHoaDon = hd.MaHoaDon);

        DELETE ts
        FROM ThiSinh ts
        INNER JOIN @DeletedThiSinh d ON d.MaThiSinh = ts.MaThiSinh
        WHERE NOT EXISTS (SELECT 1 FROM PhieuDangKyThiSinh pdkts WHERE pdkts.MaThiSinh = ts.MaThiSinh)
          AND NOT EXISTS (SELECT 1 FROM PhieuDuThi pdt WHERE pdt.MaThiSinh = ts.MaThiSinh);

        IF @CustomerCode IS NOT NULL
        BEGIN
          DELETE FROM KhachHang
          WHERE MaKhachHang = @CustomerCode
            AND NOT EXISTS (SELECT 1 FROM PhieuDangKy WHERE MaKhachHang = @CustomerCode)
            AND NOT EXISTS (SELECT 1 FROM ThiSinh WHERE MaKhachHang = @CustomerCode);
        END
      `);

    await transaction.commit();
    return { code, deleted: true };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

module.exports = {
  getRegistrations,
  getRegistrationByCode,
  getRegistrationMeta,
  createRegistration,
  updateRegistration,
  deleteRegistration,
};
