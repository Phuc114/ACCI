const { poolPromise, sql } = require('../../config/db');

function toDisplayDate(value) {
  if (!value) {
    return '';
  }

  return new Intl.DateTimeFormat('vi-VN').format(new Date(value));
}

function toDisplayTime(value) {
  if (!value) {
    return '';
  }

  return String(value).slice(0, 5);
}

function toCurrency(value) {
  return `${Number(value || 0).toLocaleString('vi-VN')} d`;
}

function formatDuration(minutes) {
  const totalMinutes = Number(minutes || 0);
  if (!totalMinutes) {
    return '';
  }

  const hours = totalMinutes / 60;
  return Number.isInteger(hours) ? `${hours}h` : `${hours.toFixed(1)}h`;
}

async function getReceptionistDashboard() {
  const pool = await poolPromise;
  const [statsResult, recentResult, rescheduleResult] = await Promise.all([
    pool.request().query(`
      SELECT
        COUNT(*) AS totalRegistrations,
        SUM(CASE WHEN TrangThaiPhieu NOT IN (N'Đã thanh toán', N'Đã hủy') THEN 1 ELSE 0 END) AS processingRegistrations,
        (SELECT COUNT(*) FROM KhachHang) AS totalCustomers,
        (SELECT COUNT(*) FROM ThiSinh) AS totalCandidates,
        (SELECT COUNT(*) FROM PhieuDangKyGiaHan WHERE NgayXuLy IS NULL) AS pendingReschedules,
        (SELECT ISNULL(SUM(SoChoTrong), 0) FROM LichThi WHERE NgayThi BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY, 30, CAST(GETDATE() AS DATE))) AS availableSeats
      FROM PhieuDangKy
    `),
    pool.request().query(`
      SELECT TOP 6
        pd.MaPhieuDangKy AS code,
        pd.NgayDangKy AS dateValue,
        kh.HoTen AS customer,
        COALESCE(NULLIF(kh.DonVi, ''), N'—') AS company,
        kh.SoDienThoai AS phone,
        COALESCE(kh.Email, N'—') AS email,
        pd.PhuongThucThanhToan AS payment,
        pd.TrangThaiPhieu AS status
      FROM PhieuDangKy pd
      INNER JOIN KhachHang kh ON kh.MaKhachHang = pd.MaKhachHang
      ORDER BY pd.NgayDangKy DESC, pd.MaPhieuDangKy DESC
    `),
    pool.request().query(`
      SELECT TOP 5
        pdkgh.MaPhieuDKGiaHan AS code,
        pdkgh.MaPhieuDuThi AS ticket,
        pdkgh.TruongHop AS reason,
        pdkgh.SoLanGiaHanDaSuDung AS changeCount,
        lt.NgayThi AS newDateValue,
        CASE
          WHEN pdkgh.NgayXuLy IS NULL THEN N'Chờ xử lý'
          ELSE N'Đã duyệt'
        END AS status
      FROM PhieuDangKyGiaHan pdkgh
      LEFT JOIN LichThi lt ON lt.MaLichThi = pdkgh.LichThiMoi
      ORDER BY pdkgh.NgayYeuCau DESC, pdkgh.MaPhieuDKGiaHan DESC
    `),
  ]);

  const stats = statsResult.recordset[0] || {};

  return {
    welcomeNote: `Hôm nay có ${stats.totalRegistrations || 0} phiếu đăng ký, ${stats.pendingReschedules || 0} yêu cầu đổi lịch chờ xử lý và còn ${stats.availableSeats || 0} suất thi trong 30 ngày tới.`,
    stats: [
      { key: 'todayRegistrations', value: String(stats.totalRegistrations || 0) },
      { key: 'processingRegistrations', value: String(stats.processingRegistrations || 0) },
      { key: 'totalCustomers', value: Number(stats.totalCustomers || 0).toLocaleString('vi-VN') },
      { key: 'totalCandidates', value: Number(stats.totalCandidates || 0).toLocaleString('vi-VN') },
      { key: 'pendingReschedules', value: String(stats.pendingReschedules || 0) },
      { key: 'availableSeats', value: String(stats.availableSeats || 0) },
    ],
    recentRegistrations: recentResult.recordset.map((item) => ({
      code: item.code,
      date: toDisplayDate(item.dateValue),
      customer: item.customer,
      company: item.company,
      phone: item.phone,
      email: item.email,
      payment: item.payment,
      status: item.status,
    })),
    rescheduleRequests: rescheduleResult.recordset.map((item) => ({
      code: item.code,
      ticket: item.ticket,
      reason: item.reason,
      count: String(item.changeCount || 0),
      newDate: toDisplayDate(item.newDateValue),
      status: item.status,
    })),
  };
}

async function getAccountantDashboard() {
  const pool = await poolPromise;
  const [statsResult, recentInvoicesResult, pendingPaymentsResult, revenueResult] = await Promise.all([
    pool.request().query(`
      SELECT
        SUM(CASE WHEN NgayLapHoaDon = CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END) AS invoicesToday,
        SUM(CASE WHEN NgayLapHoaDon = CAST(GETDATE() AS DATE) THEN TongTien ELSE 0 END) AS revenueToday,
        SUM(CASE WHEN TrangThaiThanhToan <> N'Đã thanh toán' THEN 1 ELSE 0 END) AS unpaidInvoices,
        (
          SELECT COUNT(*)
          FROM HoaDonDangKy hddk
          INNER JOIN HoaDon hd2 ON hd2.MaHoaDon = hddk.MaHoaDon
          WHERE hd2.TrangThaiThanhToan <> N'Đã thanh toán'
        ) AS pendingRegistrationInvoices,
        (
          SELECT COUNT(*)
          FROM HoaDonGiaHan hdgh
          INNER JOIN HoaDon hd3 ON hd3.MaHoaDon = hdgh.MaHoaDon
          WHERE hd3.TrangThaiThanhToan <> N'Đã thanh toán'
        ) AS pendingRenewalInvoices,
        (
          SELECT ISNULL(SUM(hd4.TongTien * ISNULL(hddk2.TroGia, 0) / 100.0), 0)
          FROM HoaDonDangKy hddk2
          INNER JOIN HoaDon hd4 ON hd4.MaHoaDon = hddk2.MaHoaDon
          WHERE MONTH(hd4.NgayLapHoaDon) = MONTH(GETDATE()) AND YEAR(hd4.NgayLapHoaDon) = YEAR(GETDATE())
        ) AS monthlySubsidy
      FROM HoaDon
    `),
    pool.request().query(`
      SELECT TOP 6
        hd.MaHoaDon AS code,
        hd.NgayLapHoaDon AS dateValue,
        hd.TongTien AS total,
        hd.HinhThucThanhToan AS method,
        hd.TrangThaiThanhToan AS status,
        nv.HoTen AS owner
      FROM HoaDon hd
      LEFT JOIN NVKeToan nv ON nv.MaNVKeToan = hd.NguoiTao
      ORDER BY hd.NgayLapHoaDon DESC, hd.MaHoaDon DESC
    `),
    pool.request().query(`
      SELECT TOP 5
        pd.MaPhieuDangKy AS code,
        kh.HoTen AS customer,
        COALESCE(NULLIF(kh.DonVi, ''), N'—') AS unit,
        hd.HinhThucThanhToan AS payment,
        CONCAT(ISNULL(hddk.TroGia, 0), '%') AS discount,
        hd.TrangThaiThanhToan AS status
      FROM HoaDonDangKy hddk
      INNER JOIN HoaDon hd ON hd.MaHoaDon = hddk.MaHoaDon
      INNER JOIN PhieuDangKy pd ON pd.MaPhieuDangKy = hddk.MaPhieuDangKy
      INNER JOIN KhachHang kh ON kh.MaKhachHang = pd.MaKhachHang
      WHERE hd.TrangThaiThanhToan <> N'Đã thanh toán'
      ORDER BY hd.NgayLapHoaDon DESC, hd.MaHoaDon DESC
    `),
    pool.request().query(`
      SELECT
        CAST(NgayLapHoaDon AS DATE) AS revenueDate,
        SUM(TongTien) AS totalRevenue
      FROM HoaDon
      WHERE NgayLapHoaDon BETWEEN DATEADD(DAY, -6, CAST(GETDATE() AS DATE)) AND CAST(GETDATE() AS DATE)
      GROUP BY CAST(NgayLapHoaDon AS DATE)
      ORDER BY revenueDate
    `),
  ]);

  const stats = statsResult.recordset[0] || {};
  const revenueMap = new Map(
    revenueResult.recordset.map((item) => [toDisplayDate(item.revenueDate), Number(item.totalRevenue || 0)])
  );

  const revenueBars = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = toDisplayDate(date);
    return {
      day: key,
      value: Number(revenueMap.get(key) || 0),
      active: index === 6,
    };
  });

  return {
    welcomeNote: `Hôm nay đã xuất ${stats.invoicesToday || 0} hóa đơn. Có ${stats.pendingRegistrationInvoices || 0} hóa đơn đăng ký và ${stats.pendingRenewalInvoices || 0} hóa đơn gia hạn đang chờ thanh toán.`,
    stats: [
      { key: 'invoicesToday', value: String(stats.invoicesToday || 0) },
      { key: 'revenueToday', value: toCurrency(stats.revenueToday || 0) },
      { key: 'unpaidInvoices', value: String(stats.unpaidInvoices || 0) },
      { key: 'pendingRegistrationInvoices', value: String(stats.pendingRegistrationInvoices || 0) },
      { key: 'pendingRenewalInvoices', value: String(stats.pendingRenewalInvoices || 0) },
      { key: 'monthlySubsidy', value: toCurrency(stats.monthlySubsidy || 0) },
    ],
    invoices: recentInvoicesResult.recordset.map((item) => ({
      code: item.code,
      date: toDisplayDate(item.dateValue),
      total: toCurrency(item.total),
      method: item.method,
      status: item.status,
      owner: item.owner || '—',
    })),
    pendingPayments: pendingPaymentsResult.recordset.map((item) => ({
      code: item.code,
      customer: item.customer,
      unit: item.unit,
      payment: item.payment,
      discount: item.discount,
      status: item.status,
    })),
    revenueBars,
    revenueSummary: {
      today: toCurrency(stats.revenueToday || 0),
      week: toCurrency(revenueBars.reduce((sum, item) => sum + item.value, 0)),
    },
  };
}

async function getExamOrganizerDashboard() {
  const pool = await poolPromise;
  const [statsResult, waitingListsResult, ticketsResult, roomsResult] = await Promise.all([
    pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM DanhSachChoPhatHanh WHERE TrangThaiPhatHanh <> N'Đã phát hành') AS waitingRelease,
        (SELECT COUNT(*) FROM PhieuDuThi) AS ticketsCreated,
        (SELECT COUNT(*) FROM LichThi WHERE NgayThi BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY, 7, CAST(GETDATE() AS DATE))) AS upcomingSchedules,
        (SELECT ISNULL(SUM(SoChoTrong), 0) FROM LichThi) AS availableSeats,
        (SELECT COUNT(DISTINCT PhongThi) FROM LichThi WHERE NgayThi BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY, 7, CAST(GETDATE() AS DATE))) AS roomsInUse,
        (
          SELECT COUNT(DISTINCT staffCode)
          FROM (
            SELECT GiamThi1 AS staffCode FROM LichThi WHERE NgayThi BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY, 7, CAST(GETDATE() AS DATE))
            UNION
            SELECT GiamThi2 AS staffCode FROM LichThi WHERE NgayThi BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY, 7, CAST(GETDATE() AS DATE))
          ) AS proctors
          WHERE staffCode IS NOT NULL
        ) AS assignedProctors
    `),
    pool.request().query(`
      SELECT TOP 6
        MaDSChoPhatHanh AS code,
        TrangThaiPhatHanh AS status,
        NgayTao AS createdAtValue,
        NguoiTao AS owner
      FROM DanhSachChoPhatHanh
      ORDER BY NgayTao DESC, MaDSChoPhatHanh DESC
    `),
    pool.request().query(`
      SELECT TOP 6
        pdt.MaPhieuDuThi AS code,
        pdt.SoBaoDanh AS candidateCode,
        pdt.NgayThi AS examDateValue,
        CONVERT(VARCHAR(5), pdt.GioThi, 108) AS examTime,
        pdt.TrangThaiPhieu AS status,
        pdt.MaThiSinh AS candidateId
      FROM PhieuDuThi pdt
      ORDER BY pdt.NgayThi DESC, pdt.MaPhieuDuThi DESC
    `),
    pool.request().query(`
      SELECT TOP 6
        pt.MaPhongThi AS roomName,
        pt.SoChoNgoi AS capacity,
        nextSchedule.NgayThi AS assignedDate,
        CONVERT(VARCHAR(5), nextSchedule.GioThi, 108) AS assignedTime,
        nextSchedule.SoChoTrong AS availableSeats
      FROM PhongThi pt
      OUTER APPLY (
        SELECT TOP 1 lt.NgayThi, lt.GioThi, lt.SoChoTrong
        FROM LichThi lt
        WHERE lt.PhongThi = pt.MaPhongThi AND lt.NgayThi >= CAST(GETDATE() AS DATE)
        ORDER BY lt.NgayThi, lt.GioThi
      ) AS nextSchedule
      ORDER BY pt.MaPhongThi
    `),
  ]);

  const stats = statsResult.recordset[0] || {};

  return {
    welcomeNote: `${stats.waitingRelease || 0} danh sách chờ phát hành. ${stats.upcomingSchedules || 0} lịch thi trong 7 ngày tới và đã tạo ${stats.ticketsCreated || 0} phiếu dự thi trong hệ thống.`,
    stats: [
      { key: 'waitingRelease', value: String(stats.waitingRelease || 0) },
      { key: 'ticketsCreated', value: String(stats.ticketsCreated || 0) },
      { key: 'upcomingSchedules', value: String(stats.upcomingSchedules || 0) },
      { key: 'availableSeats', value: String(stats.availableSeats || 0) },
      { key: 'roomsInUse', value: String(stats.roomsInUse || 0) },
      { key: 'assignedProctors', value: String(stats.assignedProctors || 0) },
    ],
    waitingLists: waitingListsResult.recordset.map((item) => ({
      code: item.code,
      status: item.status,
      createdAt: toDisplayDate(item.createdAtValue),
      owner: item.owner,
    })),
    recentTickets: ticketsResult.recordset.map((item) => ({
      code: item.code,
      candidateCode: item.candidateCode,
      examDate: toDisplayDate(item.examDateValue),
      examTime: item.examTime,
      status: item.status,
      candidateId: item.candidateId,
    })),
    roomStatuses: roomsResult.recordset.map((item) => {
      const capacity = Number(item.capacity || 0);
      const availableSeats = Number(item.availableSeats || capacity);
      const assignedSeats = Math.max(capacity - availableSeats, 0);
      const hasUpcomingSchedule = Boolean(item.assignedDate);

      return {
        name: item.roomName,
        capacity: `Suc chua: ${capacity}`,
        status: hasUpcomingSchedule ? 'Da phan cong' : 'Con trong',
        tone: hasUpcomingSchedule ? 'blue' : 'green',
        meta: hasUpcomingSchedule ? `${toDisplayDate(item.assignedDate)} ${item.assignedTime}` : `${assignedSeats}/${capacity}`,
      };
    }),
  };
}

async function getDataEntryDashboard() {
  const pool = await poolPromise;
  const [statsResult, pendingResultsResult, recentResultsResult] = await Promise.all([
    pool.request().query(`
      SELECT
        (
          SELECT COUNT(*)
          FROM BaiThi bt
          LEFT JOIN KetQua kq ON kq.MaPhieuDuThi = bt.MaPhieuDuThi
          WHERE kq.MaKetQua IS NULL
        ) AS pendingResults,
        (
          SELECT COUNT(*)
          FROM KetQua
          WHERE NgayCham = CAST(GETDATE() AS DATE)
        ) AS enteredToday,
        (SELECT COUNT(*) FROM SaiSotBaiThi) AS examErrors,
        (SELECT COUNT(*) FROM DonViChamThi) AS gradingUnits,
        (SELECT COUNT(*) FROM ChungChi) AS certificateTypes,
        (SELECT COUNT(*) FROM KetQua) AS gradedTickets
    `),
    pool.request().query(`
      SELECT TOP 6
        bt.MaBaiThi AS code,
        bt.MonThi AS subject,
        bt.MaPhieuDuThi AS ticketCode,
        dvc.TenDonVi AS grader,
        N'Chờ nhập' AS status
      FROM BaiThi bt
      LEFT JOIN KetQua kq ON kq.MaPhieuDuThi = bt.MaPhieuDuThi
      LEFT JOIN DonViChamThi dvc ON dvc.MaDonVi = bt.DonViCham
      WHERE kq.MaKetQua IS NULL
      ORDER BY bt.MaBaiThi DESC
    `),
    pool.request().query(`
      SELECT TOP 5
        kq.MaKetQua AS code,
        kq.DiemSo AS score,
        kq.Mon AS subject,
        kq.NgayCham AS gradedAtValue,
        COALESCE(kq.GhiChu, N'—') AS note
      FROM KetQua kq
      ORDER BY kq.NgayCham DESC, kq.MaKetQua DESC
    `),
  ]);

  const stats = statsResult.recordset[0] || {};

  return {
    welcomeNote: `${stats.pendingResults || 0} kỳ thi đang chờ nhập kết quả. ${stats.examErrors || 0} lỗi thi được báo cáo cần xử lý.`,
    stats: [
      { key: 'pendingResults', value: String(stats.pendingResults || 0) },
      { key: 'enteredToday', value: String(stats.enteredToday || 0) },
      { key: 'examErrors', value: String(stats.examErrors || 0) },
      { key: 'gradingUnits', value: String(stats.gradingUnits || 0) },
      { key: 'certificateTypes', value: String(stats.certificateTypes || 0) },
      { key: 'gradedTickets', value: String(stats.gradedTickets || 0) },
    ],
    pendingResults: pendingResultsResult.recordset.map((item) => ({
      code: item.code,
      subject: item.subject,
      ticketCode: item.ticketCode,
      grader: item.grader || '—',
      status: item.status,
    })),
    recentResults: recentResultsResult.recordset.map((item) => ({
      code: item.code,
      score: item.score,
      subject: item.subject,
      gradedAt: toDisplayDate(item.gradedAtValue),
      note: item.note,
    })),
  };
}

async function getProctorDashboard(maNV) {
  const pool = await poolPromise;
  const staffCode = maNV || '';

  const [statsResult, schedulesResult, nextScheduleResult] = await Promise.all([
    pool.request().input('staffCode', sql.VarChar, staffCode).query(`
      SELECT
        SUM(CASE WHEN NgayThi = CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END) AS todaySessions,
        SUM(CASE WHEN NgayThi BETWEEN CAST(GETDATE() AS DATE) AND DATEADD(DAY, 7, CAST(GETDATE() AS DATE)) THEN 1 ELSE 0 END) AS upcomingSessions,
        SUM(CASE WHEN NgayThi < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END) AS completedSessions
      FROM LichThi
      WHERE @staffCode IN (GiamThi1, GiamThi2)
    `),
    pool.request().input('staffCode', sql.VarChar, staffCode).query(`
      SELECT TOP 5
        lt.MaLichThi AS code,
        lt.NgayThi AS dateValue,
        CONVERT(VARCHAR(5), lt.GioThi, 108) + '-' +
        CONVERT(VARCHAR(5), DATEADD(MINUTE, lt.ThoiGianThi, CAST(lt.GioThi AS DATETIME)), 108) AS timeRange,
        lt.ThoiGianThi AS durationMinutes,
        lt.PhongThi AS room,
        lt.SoChoTrong AS availableSeats,
        pt.SoChoNgoi AS totalSeats,
        CASE WHEN lt.GiamThi1 = @staffCode THEN N'Giám thị 1' ELSE N'Giám thị 2' END AS roleLabel
      FROM LichThi lt
      LEFT JOIN PhongThi pt ON pt.MaPhongThi = lt.PhongThi
      WHERE @staffCode IN (lt.GiamThi1, lt.GiamThi2)
      ORDER BY lt.NgayThi, lt.GioThi
    `),
    pool.request().input('staffCode', sql.VarChar, staffCode).query(`
      SELECT TOP 1
        lt.MaLichThi AS code,
        lt.NgayThi AS dateValue,
        CONVERT(VARCHAR(5), lt.GioThi, 108) AS startTime,
        CONVERT(VARCHAR(5), DATEADD(MINUTE, lt.ThoiGianThi, CAST(lt.GioThi AS DATETIME)), 108) AS endTime,
        lt.ThoiGianThi AS durationMinutes,
        lt.PhongThi AS room,
        pt.SoChoNgoi AS totalSeats,
        lt.SoChoTrong AS availableSeats,
        CASE WHEN lt.GiamThi1 = @staffCode THEN N'Giám thị 1' ELSE N'Giám thị 2' END AS roleLabel
      FROM LichThi lt
      LEFT JOIN PhongThi pt ON pt.MaPhongThi = lt.PhongThi
      WHERE @staffCode IN (lt.GiamThi1, lt.GiamThi2) AND lt.NgayThi >= CAST(GETDATE() AS DATE)
      ORDER BY lt.NgayThi, lt.GioThi
    `),
  ]);

  const nextSchedule = nextScheduleResult.recordset[0] || null;
  const candidateCountResult = nextSchedule
    ? await pool.request().input('scheduleId', sql.VarChar, nextSchedule.code).query(`
        SELECT
          COUNT(*) AS totalCandidates
        FROM PhieuDuThi
        WHERE MaLichThi = @scheduleId
      `)
    : { recordset: [{ totalCandidates: 0 }] };

  const candidatesResult = nextSchedule
    ? await pool.request().input('scheduleId', sql.VarChar, nextSchedule.code).query(`
        SELECT TOP 8
          pdt.SoBaoDanh AS code,
          pdt.MaPhieuDuThi AS ticket,
          ts.HoTen AS name,
          ts.NgaySinh AS birthdayValue,
          ts.GioiTinh AS gender,
          pdt.TrangThaiPhieu AS status
        FROM PhieuDuThi pdt
        INNER JOIN ThiSinh ts ON ts.MaThiSinh = pdt.MaThiSinh
        WHERE pdt.MaLichThi = @scheduleId
        ORDER BY pdt.SoBaoDanh
      `)
    : { recordset: [] };

  const stats = statsResult.recordset[0] || {};
  const totalCandidates = Number(candidateCountResult.recordset[0]?.totalCandidates || 0);
  const totalSeats = Number(nextSchedule?.totalSeats || 0);
  const usedSeats = totalSeats ? totalSeats - Number(nextSchedule.availableSeats || 0) : totalCandidates;

  return {
    welcomeNote: nextSchedule
      ? `Bạn được phân công tại phòng ${nextSchedule.room} ca ${nextSchedule.startTime} - ${nextSchedule.endTime}. Có ${totalCandidates} thí sinh trong ca gần nhất.`
      : 'Hiện chưa có ca coi thi nào được phân công.',
    stats: [
      { key: 'todaySessions', value: String(stats.todaySessions || 0) },
      { key: 'upcomingSessions', value: String(stats.upcomingSessions || 0) },
      { key: 'totalCandidates', value: String(totalCandidates) },
      { key: 'room', value: nextSchedule?.room || '—' },
      { key: 'completedSessions', value: String(stats.completedSessions || 0) },
      { key: 'nextExam', value: nextSchedule?.startTime || '—' },
    ],
    schedules: schedulesResult.recordset.map((item) => {
      const total = Number(item.totalSeats || 0);
      const available = Number(item.availableSeats || 0);
      const occupied = Math.max(total - available, 0);

      return {
        code: item.code,
        date: toDisplayDate(item.dateValue),
        time: item.timeRange,
        duration: formatDuration(item.durationMinutes),
        room: item.room,
        seats: `${occupied}/${total}`,
        role: item.roleLabel,
      };
    }),
    candidates: candidatesResult.recordset.map((item) => ({
      code: item.code,
      ticket: item.ticket,
      name: item.name,
      birthday: toDisplayDate(item.birthdayValue),
      gender: item.gender,
      status: item.status,
    })),
    nextRoom: nextSchedule
      ? {
          room: nextSchedule.room,
          date: toDisplayDate(nextSchedule.dateValue),
          time: `${nextSchedule.startTime} - ${nextSchedule.endTime}`,
          capacity: String(nextSchedule.totalSeats || 0),
          candidates: `${usedSeats} / ${nextSchedule.totalSeats || 0}`,
          duration: formatDuration(nextSchedule.durationMinutes),
          role: nextSchedule.roleLabel,
        }
      : null,
  };
}

module.exports = {
  getReceptionistDashboard,
  getAccountantDashboard,
  getExamOrganizerDashboard,
  getDataEntryDashboard,
  getProctorDashboard,
};
