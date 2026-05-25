import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboard } from '../../api/dashboard';
import AppSidebar from '../../components/AppSidebar';
import LogoutModal from '../../components/LogoutModal';
import './ProctorHomePage.css';

const STAT_CONFIG = [
  { key: 'todaySessions', label: 'Ca hom nay', hint: 'Da phan cong', tone: 'blue', icon: 'clock' },
  { key: 'upcomingSessions', label: 'Ca sap toi', hint: '7 ngay toi', tone: 'sky', icon: 'calendar' },
  { key: 'totalCandidates', label: 'Tong thi sinh', hint: 'Ca sap toi', tone: 'violet', icon: 'users' },
  { key: 'room', label: 'Phong thi', hint: 'Phong dang truc', tone: 'green', icon: 'building' },
  { key: 'completedSessions', label: 'Ca da hoan thanh', hint: 'Da ket thuc', tone: 'mint', icon: 'checkCircle' },
  { key: 'nextExam', label: 'Ky thi tiep theo', hint: 'Gio bat dau', tone: 'amber', icon: 'trendUp' },
];

const quickActions = [
  { label: 'Xem lich coi thi', kind: 'primary', icon: 'calendar' },
  { label: 'Xem thi sinh', kind: 'ghost', icon: 'userCheck' },
  { label: 'Tim kiem thi sinh', kind: 'ghost', icon: 'search' },
];

function ProctorHomePage() {
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    stats: [],
    schedules: [],
    candidates: [],
    nextRoom: null,
    welcomeNote: '',
  });
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const displayName = user.name || 'Hoang Van Duc';
  const displayEmail = user.email || 'duc.hoang@acci.edu.vn';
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

    fetchDashboard('proctor', { maNV: user.maNV })
      .then((data) => {
        if (isMounted) {
          setDashboardData(data);
        }
      })
      .catch((error) => {
        console.error('Khong the tai dashboard coi thi', error);
      });

    return () => {
      isMounted = false;
    };
  }, [user.maNV]);

  const statValues = useMemo(() => {
    return Object.fromEntries((dashboardData.stats || []).map((item) => [item.key, item.value]));
  }, [dashboardData.stats]);

  const confirmLogout = () => {
    localStorage.removeItem('user');
    navigate('/');
  };

  const sidebarItems = [
    { key: 'home', icon: 'home', label: 'Trang tong quan', active: true, onClick: () => navigate('/home') },
    { key: 'schedule', icon: 'calendar', label: 'Lich coi thi' },
    { key: 'candidate', icon: 'users', label: 'Danh sach thi sinh' },
    { key: 'room', icon: 'building', label: 'Phong thi' },
  ];

  return (
    <div className="dashboard-shell">
      <AppSidebar
        variant="dashboard"
        brandSubtitle="Certification System"
        items={sidebarItems}
        onLogout={() => setShowLogout(true)}
        logoutLabel="Dang xuat"
        IconComponent={AppIcon}
      />

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <h1>Trang chu</h1>

          <div className="topbar-right">
            <button className="alert-button" type="button" aria-label="Thong bao">
              <AppIcon name="bell" />
              <span className="alert-dot" />
            </button>

            <div className="profile-block">
              <div className="profile-avatar">{initials || 'VD'}</div>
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
              <p>Nhan vien coi thi</p>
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

          <DataCard title="Lich coi thi cua toi" summary={`1-${dashboardData.schedules.length} / ${dashboardData.schedules.length} ban ghi`} page="1 / 1">
            <DataTable
              columns={['Ma lich', 'Ngay', 'Gio', 'Thoi luong', 'Phong', 'Cho ngoi', 'Vai tro', 'Thao tac']}
              rows={(dashboardData.schedules || []).map((item) => [
                <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                <span className="mono-link" key={`${item.code}-date`}>{item.date}</span>,
                item.time,
                item.duration,
                <span className="mono-link" key={`${item.code}-room`}>{item.room}</span>,
                item.seats,
                <RoleBadge key={`${item.code}-role`} label={item.role} />,
                <ActionIcons key={`${item.code}-actions`} />,
              ])}
            />
          </DataCard>

          <section className="proctor-bottom-grid">
            <DataCard
              title={dashboardData.nextRoom ? `Thi sinh - Ca tiep theo (${dashboardData.nextRoom.time}, Phong ${dashboardData.nextRoom.room})` : 'Thi sinh - Chua co ca tiep theo'}
              summary={`1-${dashboardData.candidates.length} / ${dashboardData.candidates.length} ban ghi`}
              page="1 / 1"
            >
              <DataTable
                columns={['So bao danh', 'Ma phieu', 'Ho va ten', 'Ngay sinh', 'Gioi tinh', 'Trang thai', 'Thao tac']}
                rows={(dashboardData.candidates || []).map((item) => [
                  <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                  <span className="mono-link" key={`${item.code}-ticket`}>{item.ticket}</span>,
                  item.name,
                  item.birthday,
                  item.gender,
                  <StatusBadge key={`${item.code}-status`} status={item.status} />,
                  <ActionIcons key={`${item.code}-actions`} />,
                ])}
              />
            </DataCard>

            <section className="data-card next-room-card">
              <div className="data-card-head">
                <div className="section-title">Phong thi tiep theo</div>
              </div>

              {dashboardData.nextRoom ? (
                <>
                  <div className="next-room-panel">
                    <span className="next-room-label">Phong</span>
                    <strong>{dashboardData.nextRoom.room}</strong>
                    <p>{dashboardData.nextRoom.date}</p>
                    <div className="next-room-time">{dashboardData.nextRoom.time}</div>
                  </div>

                  <div className="next-room-meta-grid">
                    <article className="next-room-meta">
                      <span>Suc chua</span>
                      <strong>{dashboardData.nextRoom.capacity} cho</strong>
                    </article>
                    <article className="next-room-meta">
                      <span>Thi sinh</span>
                      <strong>{dashboardData.nextRoom.candidates}</strong>
                    </article>
                    <article className="next-room-meta">
                      <span>Thoi luong</span>
                      <strong>{dashboardData.nextRoom.duration}</strong>
                    </article>
                    <article className="next-room-meta">
                      <span>Vai tro</span>
                      <strong>{dashboardData.nextRoom.role}</strong>
                    </article>
                  </div>
                </>
              ) : (
                <div className="next-room-panel">
                  <strong>Chua co lich truc</strong>
                </div>
              )}
            </section>
          </section>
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
    'Chưa thi': 'badge-warning',
    'Đã thi': 'badge-success',
    'Vắng thi': 'badge-danger',
  };

  return <span className={`status-badge ${classNameMap[status] || 'badge-info'}`}>{status}</span>;
}

function RoleBadge({ label }) {
  const className = label.includes('2') ? 'badge-role-secondary' : 'badge-role-primary';
  return <span className={`role-badge ${className}`}>{label}</span>;
}

function ActionIcons() {
  return (
    <div className="action-icons">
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
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
        <circle cx="9.5" cy="7" r="3" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 4.13a3 3 0 0 1 0 5.74" />
      </>
    ),
    building: (
      <>
        <path d="M4 21V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14" />
        <path d="M9 21v-4h2v4M8 9h1M12 9h1M8 13h1M12 13h1M16 11h4v10h-4z" />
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
    trendUp: (
      <>
        <path d="M4 16 9 11l3 3 6-7" />
        <path d="M14 7h4v4" />
      </>
    ),
    userCheck: (
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M2 21a7 7 0 0 1 14 0" />
        <path d="m16 11 2 2 4-4" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="6" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="2.5" />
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

export default ProctorHomePage;
