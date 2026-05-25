import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboard } from '../../api/dashboard';
import AppSidebar from '../../components/AppSidebar';
import LogoutModal from '../../components/LogoutModal';
import './DataEntryHomePage.css';

const STAT_CONFIG = [
  { key: 'pendingResults', label: 'Cho nhap ket qua', hint: 'Can nhap', tone: 'amber', icon: 'clock' },
  { key: 'enteredToday', label: 'Da nhap hom nay', hint: 'Ket qua da nhap', tone: 'green', icon: 'checkCircle' },
  { key: 'examErrors', label: 'Loi ky thi', hint: 'Su co duoc bao cao', tone: 'rose', icon: 'warning' },
  { key: 'gradingUnits', label: 'Don vi cham thi', hint: 'Dang hoat dong', tone: 'blue', icon: 'building' },
  { key: 'certificateTypes', label: 'Loai chung chi', hint: 'Danh muc chung chi', tone: 'violet', icon: 'award' },
  { key: 'gradedTickets', label: 'Phieu da cham', hint: 'Tong ket qua', tone: 'sky', icon: 'chart' },
];

const quickActions = [
  { label: 'Nhap ket qua', kind: 'primary', icon: 'checkCircle' },
  { label: 'Bao cao loi', kind: 'ghost', icon: 'warning' },
  { label: 'Xem chung chi', kind: 'ghost', icon: 'award' },
];

function DataEntryHomePage() {
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    stats: [],
    pendingResults: [],
    recentResults: [],
    welcomeNote: '',
  });
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const displayName = user.name || 'Pham Thi Lan';
  const displayEmail = user.email || 'lan.pham@acci.edu.vn';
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

    fetchDashboard('data-entry')
      .then((data) => {
        if (isMounted) {
          setDashboardData(data);
        }
      })
      .catch((error) => {
        console.error('Khong the tai dashboard nhap lieu', error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const statValues = useMemo(() => {
    return Object.fromEntries((dashboardData.stats || []).map((item) => [item.key, item.value]));
  }, [dashboardData.stats]);

  const confirmLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  const sidebarItems = [
    { key: 'home', icon: 'home', label: 'Trang tong quan', active: true, onClick: () => navigate('/home') },
    { key: 'exam', icon: 'calendar', label: 'Ky thi' },
    { key: 'result', icon: 'chart', label: 'Ket qua' },
    { key: 'certificate', icon: 'award', label: 'Chung chi' },
    { key: 'issue', icon: 'warningTriangle', label: 'Loi thi', badge: '2' },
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
              <div className="profile-avatar">{initials || 'TL'}</div>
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
              <p>Nhan vien nhap lieu</p>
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
                  <AppIcon name={action.icon} />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </section>

          <DataCard title="Ky thi cho nhap ket qua" summary={`1-${dashboardData.pendingResults.length} / ${dashboardData.pendingResults.length} ban ghi`} page="1 / 1">
            <DataTable
              columns={['Ma ky thi', 'Mon thi', 'Ma phieu', 'Don vi cham', 'Trang thai', 'Thao tac']}
              rows={(dashboardData.pendingResults || []).map((item) => [
                <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                item.subject,
                <span className="mono-link" key={`${item.code}-ticket`}>{item.ticketCode}</span>,
                item.grader,
                <StatusBadge key={`${item.code}-status`} status={item.status} />,
                <ActionIcons key={`${item.code}-actions`} editable />,
              ])}
            />
          </DataCard>

          <DataCard title="Ket qua da nhap gan day" summary={`1-${dashboardData.recentResults.length} / ${dashboardData.recentResults.length} ban ghi`} page="1 / 1">
            <DataTable
              columns={['Ma ket qua', 'Diem', 'Mon thi', 'Ngay cham', 'Ghi chu', 'Thao tac']}
              rows={(dashboardData.recentResults || []).map((item) => [
                <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                <span className="mono-link" key={`${item.code}-score`}>{item.score}</span>,
                item.subject,
                <span className="mono-link" key={`${item.code}-graded-at`}>{item.gradedAt}</span>,
                item.note,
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

function DataCard({ children, page, summary, title }) {
  return (
    <section className="data-card">
      <div className="data-card-head">
        <div className="section-title">{title}</div>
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
    'Chờ nhập': 'badge-warning',
    'Đang thực hiện': 'badge-info',
  };

  return <span className={`status-badge ${classNameMap[status] || 'badge-info'}`}>{status}</span>;
}

function ActionIcons({ editable = false }) {
  return (
    <div className="action-icons">
      {editable ? (
        <button type="button" aria-label="Nhap ket qua">
          <AppIcon name="edit" />
        </button>
      ) : null}
      <button type="button" aria-label="Xem">
        <AppIcon name="eye" />
      </button>
    </div>
  );
}

function AppIcon({ name }) {
  const icons = {
    home: <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />,
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
      </>
    ),
    chart: (
      <>
        <path d="M6 19V9M12 19V5M18 19v-8" />
      </>
    ),
    award: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M8.5 12.5 7 21l5-3 5 3-1.5-8.5" />
      </>
    ),
    warningTriangle: (
      <>
        <path d="M12 4 3 20h18L12 4Z" />
        <path d="M12 10v4M12 17h.01" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5M21 12H9" />
      </>
    ),
    bell: (
      <>
        <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l2.5 2.5" />
      </>
    ),
    checkCircle: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="m9.5 12 1.8 1.8 3.7-3.8" />
      </>
    ),
    warning: (
      <>
        <path d="M12 4 3 20h18L12 4Z" />
        <path d="M12 10v4M12 17h.01" />
      </>
    ),
    building: (
      <>
        <path d="M4 21V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14" />
        <path d="M9 21v-4h2v4M8 9h1M12 9h1M8 13h1M12 13h1M16 11h4v10h-4z" />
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
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
  };

  return (
    <svg className="app-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
}

export default DataEntryHomePage;
