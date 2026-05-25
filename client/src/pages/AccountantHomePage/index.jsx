import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboard } from '../../api/dashboard';
import AppSidebar from '../../components/AppSidebar';
import LogoutModal from '../../components/LogoutModal';
import './AccountantHomePage.css';

const STAT_CONFIG = [
  { key: 'invoicesToday', label: 'Hoa don hom nay', hint: 'Da xuat trong ngay', tone: 'blue', icon: 'clipboard' },
  { key: 'revenueToday', label: 'Doanh thu hom nay', hint: 'Tong thu trong ngay', tone: 'green', icon: 'trendUp' },
  { key: 'unpaidInvoices', label: 'Hoa don chua thanh toan', hint: 'Can xu ly', tone: 'rose', icon: 'warning' },
  { key: 'pendingRegistrationInvoices', label: 'HD dang ky cho TT', hint: 'Cho thanh toan', tone: 'amber', icon: 'receipt' },
  { key: 'pendingRenewalInvoices', label: 'HD doi lich cho TT', hint: 'Gia han dang cho', tone: 'amber', icon: 'refresh' },
  { key: 'monthlySubsidy', label: 'Tong tro cap', hint: 'Thang nay', tone: 'violet', icon: 'wallet' },
];

const quickActions = [
  { label: 'Tao HD dang ky', kind: 'primary' },
  { label: 'Tao HD doi lich', kind: 'ghost' },
  { label: 'Xac nhan thanh toan', kind: 'ghost' },
  { label: 'Xem doanh thu', kind: 'ghost' },
];

function AccountantHomePage() {
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Tat ca');
  const [paymentFilter, setPaymentFilter] = useState('Tat ca');
  const [dashboardData, setDashboardData] = useState({
    stats: [],
    invoices: [],
    pendingPayments: [],
    revenueBars: [],
    revenueSummary: { today: '0 d', week: '0 d' },
    welcomeNote: '',
  });
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const displayName = user.name || 'Tran Van Binh';
  const displayEmail = user.email || 'binh.tran@acci.edu.vn';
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

    fetchDashboard('accountant')
      .then((data) => {
        if (isMounted) {
          setDashboardData(data);
        }
      })
      .catch((error) => {
        console.error('Khong the tai dashboard ke toan', error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const statValues = useMemo(() => {
    return Object.fromEntries((dashboardData.stats || []).map((item) => [item.key, item.value]));
  }, [dashboardData.stats]);

  const filteredInvoices = useMemo(() => {
    return (dashboardData.invoices || []).filter((item) => {
      const matchesStatus = statusFilter === 'Tat ca' || item.status === statusFilter;
      const matchesPayment = paymentFilter === 'Tat ca' || item.method === paymentFilter;
      return matchesStatus && matchesPayment;
    });
  }, [dashboardData.invoices, paymentFilter, statusFilter]);

  const maxRevenue = useMemo(() => {
    return Math.max(...(dashboardData.revenueBars || []).map((item) => item.value || 0), 1);
  }, [dashboardData.revenueBars]);

  const confirmLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  const sidebarItems = [
    { key: 'home', icon: 'home', label: 'Trang tong quan', active: true, onClick: () => navigate('/home') },
    { key: 'invoice', icon: 'receipt', label: 'Hoa don', badge: '7' },
    { key: 'register-pay', icon: 'file', label: 'TT dang ky', badge: '4' },
    { key: 'renew-pay', icon: 'refresh', label: 'TT doi lich', badge: '2' },
  ];

  return (
    <div className="dashboard-shell">
      <AppSidebar
        variant="dashboard"
        brandSubtitle="Certification System"
        items={sidebarItems}
        onLogout={() => setShowLogout(true)}
        logoutLabel="Dang xuat"
        version="v2.1.4 - May 2026"
        IconComponent={AppIcon}
      />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <h1>Dashboard</h1>

          <div className="topbar-right">
            <button className="alert-button" type="button" aria-label="Thong bao">
              <AppIcon name="bell" />
              <span className="alert-dot" />
            </button>

            <div className="profile-block">
              <div className="profile-avatar">{initials || 'VB'}</div>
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
              <h2>Chao mung tro lai, {displayName.split(' ').slice(-1)[0]}</h2>
              <p className="welcome-date">{today}</p>
              <p className="welcome-note">{dashboardData.welcomeNote || 'Dang tai du lieu dashboard...'}</p>
            </div>

            <div className="current-role">
              <span>Vai tro hien tai</span>
              <p>Nhan vien ke toan</p>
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
            <div className="section-title">Thao tac nhanh</div>
            <div className="actions-row">
              {quickActions.map((action) => (
                <button key={action.label} className={`action-button action-${action.kind}`} type="button">
                  <AppIcon name={action.kind === 'primary' ? 'plus' : 'spark'} />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </section>

          <DataCard
            title="Hoa don gan day"
            summary={`1-${filteredInvoices.length} / ${filteredInvoices.length} ban ghi`}
            page="1 / 1"
            filters={(
              <InvoiceFilters
                paymentFilter={paymentFilter}
                setPaymentFilter={setPaymentFilter}
                setStatusFilter={setStatusFilter}
                statusFilter={statusFilter}
              />
            )}
          >
            <DataTable
              columns={['Ma hoa don', 'Ngay', 'Tong tien', 'PTTT', 'Trang thai', 'Nguoi tao', 'Thao tac']}
              rows={filteredInvoices.map((item) => [
                <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                <span className="mono-link" key={`${item.code}-date`}>{item.date}</span>,
                <span className="mono-link" key={`${item.code}-total`}>{item.total}</span>,
                item.method,
                <StatusBadge key={`${item.code}-status`} status={item.status} />,
                item.owner,
                <ActionIcons key={`${item.code}-actions`} accountant />,
              ])}
            />
          </DataCard>

          <section className="accountant-bottom-grid">
            <DataCard title="Thanh toan dang cho" summary={`1-${dashboardData.pendingPayments.length} / ${dashboardData.pendingPayments.length} ban ghi`} page="1 / 1">
              <DataTable
                columns={['Ma DK', 'Khach hang', 'Don vi', 'Thanh toan', 'Muc chiet khau', 'Trang thai', 'Thao tac']}
                rows={(dashboardData.pendingPayments || []).map((item) => [
                  <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                  item.customer,
                  item.unit,
                  item.payment,
                  item.discount,
                  <StatusBadge key={`${item.code}-status`} status={item.status} />,
                  <ActionIcons key={`${item.code}-actions`} accountant compact />,
                ])}
              />
            </DataCard>

            <section className="data-card revenue-card">
              <div className="data-card-head revenue-head">
                <div>
                  <div className="section-title">Doanh thu theo ngay</div>
                  <span className="revenue-subtitle">7 ngay qua</span>
                </div>
              </div>

              <div className="revenue-chart">
                <div className="revenue-grid-lines">
                  {[100, 75, 50, 25, 0].map((tick) => (
                    <div key={tick} className="revenue-grid-row">
                      <span>{Math.round((maxRevenue * tick) / 100 / 1000000)}M</span>
                      <div />
                    </div>
                  ))}
                </div>

                <div className="revenue-bars">
                  {(dashboardData.revenueBars || []).map((bar) => (
                    <div key={bar.day} className="revenue-bar-group">
                      <div className={`revenue-bar ${bar.active ? 'active' : ''}`} style={{ height: `${(bar.value / maxRevenue) * 100}%` }} />
                      <span>{bar.day}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="revenue-summary">
                <div className="revenue-summary-card today">
                  <span>Hom nay</span>
                  <strong>{dashboardData.revenueSummary.today}</strong>
                </div>
                <div className="revenue-summary-card month">
                  <span>Tong 7 ngay</span>
                  <strong>{dashboardData.revenueSummary.week}</strong>
                </div>
              </div>
            </section>
          </section>
        </div>
      </main>

      {showLogout && <LogoutModal onConfirm={confirmLogout} onCancel={() => setShowLogout(false)} />}
    </div>
  );
}

function InvoiceFilters({ paymentFilter, setPaymentFilter, setStatusFilter, statusFilter }) {
  return (
    <div className="table-filters">
      <label className="filter-select-wrap">
        <span className="sr-only">Trang thai</span>
        <select className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="Tat ca">Trang thai: Tat ca</option>
          <option value="Đã thanh toán">Da thanh toan</option>
          <option value="Chờ duyệt">Cho duyet</option>
          <option value="Chờ thanh toán">Cho thanh toan</option>
        </select>
        <AppIcon name="chevronDown" />
      </label>

      <label className="filter-select-wrap">
        <span className="sr-only">Thanh toan</span>
        <select className="filter-select" value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)}>
          <option value="Tat ca">Thanh toan: Tat ca</option>
          <option value="Chuyển khoản">Chuyen khoan</option>
          <option value="Tiền mặt">Tien mat</option>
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
          <button type="button" aria-label="Trang truoc">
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
    'Đã thanh toán': 'badge-success',
    'Chờ duyệt': 'badge-warning',
    'Đang xử lý': 'badge-info',
    'Chờ thanh toán': 'badge-danger',
  };

  return <span className={`status-badge ${classNameMap[status] || 'badge-info'}`}>{status}</span>;
}

function ActionIcons({ accountant = false, compact = false }) {
  const secondary = accountant ? 'download' : 'edit';
  const tertiary = accountant && compact ? 'payment' : accountant ? null : 'print';

  return (
    <div className="action-icons">
      <button type="button" aria-label="Xem">
        <AppIcon name="eye" />
      </button>
      <button type="button" aria-label={accountant ? 'Tai xuong' : 'Sua'}>
        <AppIcon name={secondary} />
      </button>
      {tertiary ? (
        <button type="button" aria-label="Thanh toan">
          <AppIcon name={tertiary} />
        </button>
      ) : null}
    </div>
  );
}

function AppIcon({ name }) {
  const icons = {
    home: <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />,
    file: (
      <>
        <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
        <path d="M14 3v5h5" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3" />
        <path d="M4 4v5h5M20 20v-5h-5" />
      </>
    ),
    receipt: (
      <>
        <path d="M7 3h10v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5V5a2 2 0 0 1 2-2Z" />
        <path d="M9 8h6M9 12h6" />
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
    trendUp: (
      <>
        <path d="M4 16 9 11l3 3 6-7" />
        <path d="M14 7h4v4" />
      </>
    ),
    warning: (
      <>
        <path d="M12 4 3 20h18L12 4Z" />
        <path d="M12 10v4M12 17h.01" />
      </>
    ),
    wallet: (
      <>
        <path d="M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
        <path d="M16 12h3" />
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
    download: (
      <>
        <path d="M12 4v11" />
        <path d="m8 11 4 4 4-4" />
        <path d="M5 19h14" />
      </>
    ),
    payment: (
      <>
        <rect x="4" y="6" width="16" height="12" rx="2" />
        <path d="M4 10h16M8 14h3" />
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

export default AccountantHomePage;
