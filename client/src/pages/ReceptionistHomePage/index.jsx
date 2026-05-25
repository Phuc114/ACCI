import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboard } from '../../api/dashboard';
import AppSidebar from '../../components/AppSidebar';
import LogoutModal from '../../components/LogoutModal';
import './ReceptionistHomePage.css';

const STAT_CONFIG = [
  { key: 'todayRegistrations', label: 'Đăng ký hôm nay', hint: 'Tổng số phiếu đăng ký', tone: 'blue', icon: 'clipboard' },
  { key: 'processingRegistrations', label: 'Đang xử lý', hint: 'Cần tiếp nhận theo dõi', tone: 'amber', icon: 'clock' },
  { key: 'totalCustomers', label: 'Tổng khách hàng', hint: 'Hồ sơ trong hệ thống', tone: 'sky', icon: 'users' },
  { key: 'totalCandidates', label: 'Thí sinh đăng ký', hint: 'Dữ liệu thí sinh hiện có ', tone: 'violet', icon: 'userCheck' },
  { key: 'pendingReschedules', label: 'Đổi lịch chờ duyệt', hint: 'Yêu cầu chưa xử lý', tone: 'rose', icon: 'refresh' },
  { key: 'availableSeats', label: 'Suất thi còn trống', hint: 'Trong 30 ngày tới', tone: 'green', icon: 'calendar' },
];

const quickActions = [
  { label: 'Đăng ký mới', kind: 'primary', route: '/register/new' },
  { label: 'Thêm khách hàng', kind: 'ghost' },
  { label: 'Thêm thí sinh', kind: 'ghost' },
  { label: 'Yêu cầu đổi lịch', kind: 'ghost' },
];

function ReceptionistHomePage() {
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Tat ca');
  const [paymentFilter, setPaymentFilter] = useState('Tat ca');
  const [dashboardData, setDashboardData] = useState({
    stats: [],
    recentRegistrations: [],
    rescheduleRequests: [],
    welcomeNote: '',
  });
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const displayName = user.name || 'Nguyen Thi Huong';
  const displayEmail = user.email || 'huong.nguyen@acci.edu.vn';
  const initials = useMemo(() => {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    return parts.slice(-2).map((part) => part[0]?.toUpperCase() || '').join('');
  }, [displayName]);

  const today = useMemo(() => {
    return new Intl.DateTimeFormat('vi-VN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  }, []);

  useEffect(() => {
    let isMounted = true;

    fetchDashboard('receptionist')
      .then((data) => {
        if (isMounted) {
          setDashboardData(data);
        }
      })
      .catch((error) => {
        console.error('Khong the tai dashboard tiep nhan', error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const statValues = useMemo(() => {
    return Object.fromEntries((dashboardData.stats || []).map((item) => [item.key, item.value]));
  }, [dashboardData.stats]);

  const filteredRegistrations = useMemo(() => {
    return (dashboardData.recentRegistrations || []).filter((item) => {
      const matchesStatus = statusFilter === 'Tat ca' || item.status === statusFilter;
      const matchesPayment = paymentFilter === 'Tat ca' || item.payment === paymentFilter;
      return matchesStatus && matchesPayment;
    });
  }, [dashboardData.recentRegistrations, paymentFilter, statusFilter]);

  const confirmLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  const sidebarItems = [
    { key: 'home', icon: 'home', label: 'Trang tổng quan', active: true, onClick: () => navigate('/home') },
    { key: 'register', icon: 'file', label: 'Đăng ký', badge: '5', onClick: () => navigate('/register') },
    { key: 'customers', icon: 'users', label: 'Khách hàng' },
    { key: 'candidates', icon: 'user', label: 'Thí sinh' },
    { key: 'reschedule', icon: 'refresh', label: 'Đổi lịch', badge: '3' },
    { key: 'schedule', icon: 'calendar', label: 'Lịch thi' },
  ];

  return (
    <div className="dashboard-shell">
      <AppSidebar
        variant="dashboard"
        brandSubtitle="Certification System"
        items={sidebarItems}
        onLogout={() => setShowLogout(true)}
        logoutLabel="Đăng xuất"
        IconComponent={AppIcon}
      />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <h1>Trang chủ</h1>

          <div className="topbar-right">
            <button className="alert-button" type="button" aria-label="Thông báo">
              <AppIcon name="bell" />
              <span className="alert-dot" />
            </button>

            <div className="profile-block">
              <div className="profile-avatar">{initials || 'TH'}</div>
              <div className="profile-copy">
                <strong>{displayName}</strong>
                <span>{displayEmail}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="welcome-card">
            <div className="welcome-copy">
              <h2>Chào mừng trở lại, {displayName.split(' ').slice(-1)[0]}</h2>
              <p className="welcome-date">{today}</p>
              <p className="welcome-note">{dashboardData.welcomeNote || 'Dang tai du lieu dashboard...'}</p>
            </div>

            <div className="current-role">
              <span>Vai trò hiện tại</span>
              <p>Nhân viên tiếp nhận</p>
            </div>
          </section>

          <section className="stats-grid">
            {STAT_CONFIG.map((item) => (
              <article key={item.key} className={`stat-card stat-${item.tone}`}>
                <div className="stat-icon">
                  <AppIcon name={item.icon} />
                </div>
                <div className="stat-copy">
                  <span>{item.label}</span>
                  <strong>{statValues[item.key] || '0'}</strong>
                  <p>{item.hint}</p>
                </div>
              </article>
            ))}
          </section>

          <section className="actions-card">
            <div className="section-title">Thao tác nhanh</div>
            <div className="actions-row">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  className={`action-button action-${action.kind}`}
                  type="button"
                  onClick={() => action.route && navigate(action.route)}
                >
                  <AppIcon name={action.kind === 'primary' ? 'plus' : 'spark'} />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </section>

          <DataCard
            title="Đăng ký gần đây"
            summary={`1-${filteredRegistrations.length} / ${filteredRegistrations.length} ban ghi`}
            page="1 / 1"
            filters={(
              <RegistrationFilters
                paymentFilter={paymentFilter}
                setPaymentFilter={setPaymentFilter}
                setStatusFilter={setStatusFilter}
                statusFilter={statusFilter}
              />
            )}
          >
            <DataTable
              columns={['Mã ĐK', 'Ngày', 'Tên khách hàng', 'Đơn vị / Công ty', 'Điện thoại', 'Email', 'Thanh toán', 'Trạng thái', 'Thao tác']}
              rows={filteredRegistrations.map((item) => [
                <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                <span className="mono-link" key={`${item.code}-date`}>{item.date}</span>,
                item.customer,
                item.company,
                <span className="mono-link" key={`${item.code}-phone`}>{item.phone}</span>,
                item.email,
                item.payment,
                <StatusBadge key={`${item.code}-status`} status={item.status} />,
                <ActionIcons key={`${item.code}-actions`} />,
              ])}
            />
          </DataCard>

          <DataCard
            title="Yêu cầu đổi lịch đang chờ"
            summary={`1-${dashboardData.rescheduleRequests.length} / ${dashboardData.rescheduleRequests.length} ban ghi`}
            page="1 / 1"
          >
            <DataTable
              columns={['Mã đổi lịch', 'Mã phiếu', 'Lý do', 'Số lần đổi', 'Lịch mới', 'Trạng thái', 'Thao tác']}
              rows={(dashboardData.rescheduleRequests || []).map((item) => [
                <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                <span className="mono-link" key={`${item.code}-ticket`}>{item.ticket}</span>,
                item.reason,
                <span className={Number(item.count) >= 2 ? 'count-alert' : 'count-normal'} key={`${item.code}-count`}>{item.count}</span>,
                <span className="mono-link" key={`${item.code}-date`}>{item.newDate}</span>,
                <StatusBadge key={`${item.code}-status`} status={item.status} />,
                <ActionIcons key={`${item.code}-actions`} />,
              ])}
            />
          </DataCard>
        </div>
      </main>

      {showLogout && <LogoutModal onConfirm={confirmLogout} onCancel={() => setShowLogout(false)} />}
    </div>
  );
}

function RegistrationFilters({ paymentFilter, setPaymentFilter, setStatusFilter, statusFilter }) {
  return (
    <div className="table-filters">
      <label className="filter-select-wrap">
        <span className="sr-only">Trạng thái</span>
        <select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="Tat ca">Trạng thái: Tất cả</option>
          <option value="Chờ thanh toán">Chờ thanh toán</option>
          <option value="Đang xử lý">Đang xử lý</option>
          <option value="Đã thanh toán">Đã thanh toán</option>
          <option value="Đã hủy">Đã hủy</option>
        </select>
        <AppIcon name="chevronDown" />
      </label>

      <label className="filter-select-wrap">
        <span className="sr-only">Thanh toán</span>
        <select className="filter-select" value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)}>
          <option value="Tat ca">Thanh toán: Tất cả</option>
          <option value="Chuyển khoản">Chuyển khoản</option>
          <option value="Tiền mặt">Tiền mặt</option>
        </select>
        <AppIcon name="chevronDown" />
      </label>
    </div>
  );
}

function DataCard({ children, filters, page, summary, title }) {
  return (
    <section className="data-card">
      <div className="data-card-head">
        <div className="section-title">{title}</div>
        {filters}
      </div>
      {children}
      <div className="data-card-foot">
        <span>{summary}</span>
        <div className="pager">
          <button type="button" aria-label="Trang trước">
            <AppIcon name="chevronLeft" />
          </button>
          <span>{page}</span>
          <button type="button" aria-label="Trang sau">
            <AppIcon name="chevronRight" />
          </button>
        </div>
      </div>
    </section>
  );
}

function DataTable({ columns, rows }) {
  return (
    <div className="table-wrap">
      <table className="dashboard-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusBadge({ status }) {
  const classNameMap = {
    'Chờ xử lý': 'badge-warning',
    'Chờ thanh toán': 'badge-warning',
    'Đang xử lý': 'badge-info',
    'Đã thanh toán': 'badge-success',
    'Đã duyệt': 'badge-success',
    'Đã hủy': 'badge-danger',
  };

  return <span className={`status-badge ${classNameMap[status] || 'badge-info'}`}>{status}</span>;
}

function ActionIcons() {
  return (
    <div className="action-icons">
      <button type="button" aria-label="Xem">
        <AppIcon name="eye" />
      </button>
      <button type="button" aria-label="Sửa">
        <AppIcon name="edit" />
      </button>
      <button type="button" aria-label="In">
        <AppIcon name="print" />
      </button>
    </div>
  );
}

function AppIcon({ name }) {
  const icons = {
    home: (
      <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
    ),
    file: (
      <>
        <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
        <path d="M14 3v5h5" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
        <circle cx="9.5" cy="7" r="3" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 4.13a3 3 0 0 1 0 5.74" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3" />
        <path d="M4 4v5h5M20 20v-5h-5" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5M21 12H9" />
      </>
    ),
    chevronDown: <path d="m6 9 6 6 6-6" />,
    bell: (
      <>
        <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </>
    ),
    clipboard: (
      <>
        <rect x="6" y="4" width="12" height="17" rx="2" />
        <path d="M9 4.5h6a1.5 1.5 0 0 0-3 0 1.5 1.5 0 0 0-3 0ZM9 10h6M9 14h6" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l2.5 2.5" />
      </>
    ),
    userCheck: (
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M2 21a7 7 0 0 1 14 0" />
        <path d="m16 11 2 2 4-4" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.8 4.7L18.5 9l-4.7 1.3L12 15l-1.8-4.7L5.5 9l4.7-1.3z" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    edit: (
      <>
        <path d="M4 20h4l10-10-4-4L4 16v4Z" />
        <path d="m12 6 4 4" />
      </>
    ),
    print: (
      <>
        <path d="M7 8V3h10v5M7 17H6a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1" />
        <path d="M7 14h10v7H7z" />
      </>
    ),
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
  };

  return (
    <svg className="app-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}

export default ReceptionistHomePage;
