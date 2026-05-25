import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboard } from '../../api/dashboard';
import AppSidebar from '../../components/AppSidebar';
import LogoutModal from '../../components/LogoutModal';
import './ExamOrganizerHomePage.css';

const STAT_CONFIG = [
  { key: 'waitingRelease', label: 'Cho phat hanh', hint: 'San sang phat hanh', tone: 'amber', icon: 'send' },
  { key: 'ticketsCreated', label: 'Phieu da tao', hint: 'Tong so phieu du thi', tone: 'blue', icon: 'file' },
  { key: 'upcomingSchedules', label: 'Lich thi sap toi', hint: 'Trong 7 ngay toi', tone: 'sky', icon: 'calendar' },
  { key: 'availableSeats', label: 'Suat con trong', hint: 'Tat ca phong', tone: 'green', icon: 'checkCircle' },
  { key: 'roomsInUse', label: 'Phong dang dung', hint: 'Phong co lich sap toi', tone: 'violet', icon: 'building' },
  { key: 'assignedProctors', label: 'Giam thi phan cong', hint: 'Trong 7 ngay toi', tone: 'indigo', icon: 'userCheck' },
];

const quickActions = [
  { label: 'Phat hanh phieu', kind: 'primary' },
  { label: 'Tao so bao danh', kind: 'ghost' },
  { label: 'In phieu du thi', kind: 'ghost' },
];

function ExamOrganizerHomePage() {
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    stats: [],
    waitingLists: [],
    recentTickets: [],
    roomStatuses: [],
    welcomeNote: '',
  });
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const displayName = user.name || 'Le Minh Tuan';
  const displayEmail = user.email || 'tuan.le@acci.edu.vn';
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

    fetchDashboard('organizer')
      .then((data) => {
        if (isMounted) {
          setDashboardData(data);
        }
      })
      .catch((error) => {
        console.error('Khong the tai dashboard to chuc thi', error);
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
    { key: 'waiting', icon: 'send', label: 'Cho phat hanh', badge: '3' },
    { key: 'ticket', icon: 'file', label: 'Phieu du thi' },
    { key: 'schedule', icon: 'calendar', label: 'Lich thi' },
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
              <div className="profile-avatar">{initials || 'MT'}</div>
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
              <p>Nhan vien to chuc thi</p>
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
                  <AppIcon name={action.kind === 'primary' ? 'send' : action.label.includes('In') ? 'print' : 'spark'} />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>
          </section>

          <DataCard title="Danh sach cho phat hanh" summary={`1-${dashboardData.waitingLists.length} / ${dashboardData.waitingLists.length} ban ghi`} page="1 / 1">
            <DataTable
              columns={['Ma danh sach', 'Trang thai PH', 'Ngay tao', 'Nguoi tao', 'Thao tac']}
              rows={(dashboardData.waitingLists || []).map((item) => [
                <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                <StatusBadge key={`${item.code}-status`} status={item.status} />,
                <span className="mono-link" key={`${item.code}-date`}>{item.createdAt}</span>,
                item.owner,
                <ActionIcons key={`${item.code}-actions`} releaseList />,
              ])}
            />
          </DataCard>

          <section className="organizer-bottom-grid">
            <DataCard title="Phieu du thi gan day" summary={`1-${dashboardData.recentTickets.length} / ${dashboardData.recentTickets.length} ban ghi`} page="1 / 1">
              <DataTable
                columns={['Ma phieu', 'So bao danh', 'Ngay thi', 'Gio thi', 'Trang thai', 'Ma thi sinh', 'Thao tac']}
                rows={(dashboardData.recentTickets || []).map((item) => [
                  <span className="mono-link" key={`${item.code}-code`}>{item.code}</span>,
                  <span className="mono-link" key={`${item.code}-candidate-code`}>{item.candidateCode}</span>,
                  <span className="mono-link" key={`${item.code}-date`}>{item.examDate}</span>,
                  item.examTime,
                  <StatusBadge key={`${item.code}-status`} status={item.status} />,
                  <span className="mono-link" key={`${item.code}-candidate-id`}>{item.candidateId}</span>,
                  <ActionIcons key={`${item.code}-actions`} />,
                ])}
              />
            </DataCard>

            <section className="data-card room-status-card">
              <div className="data-card-head room-status-head">
                <div>
                  <div className="section-title">Trang thai phong thi</div>
                  <span className="room-status-subtitle">{dashboardData.roomStatuses.length} phong dang theo doi</span>
                </div>
              </div>

              <div className="room-status-grid">
                {(dashboardData.roomStatuses || []).map((room) => (
                  <article key={room.name} className={`room-status-item room-${room.tone}`}>
                    <strong>{room.name}</strong>
                    <span>{room.capacity}</span>
                    <p>{room.status}</p>
                    {room.meta ? <small>{room.meta}</small> : null}
                  </article>
                ))}
              </div>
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
    'Chờ phát hành': 'badge-warning',
    'Đang xử lý': 'badge-info',
    'Đã phát hành': 'badge-success',
    'Chưa thi': 'badge-warning',
    'Đã thi': 'badge-success',
  };

  return <span className={`status-badge ${classNameMap[status] || 'badge-info'}`}>{status}</span>;
}

function ActionIcons({ releaseList = false }) {
  return (
    <div className="action-icons">
      <button type="button" aria-label="Xem">
        <AppIcon name="eye" />
      </button>
      <button type="button" aria-label={releaseList ? 'Phat hanh' : 'Gui'}>
        <AppIcon name="send" />
      </button>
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
    send: (
      <>
        <path d="M21 3 9 15" />
        <path d="m21 3-7 18-4-10-10-4Z" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 11h18" />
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
    checkCircle: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="m9.5 12 1.8 1.8 3.7-3.8" />
      </>
    ),
    userCheck: (
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M2 21a7 7 0 0 1 14 0" />
        <path d="m16 11 2 2 4-4" />
      </>
    ),
    spark: (
      <>
        <path d="m12 3 1.8 4.7L18.5 9l-4.7 1.3L12 15l-1.8-4.7L5.5 9l4.7-1.3z" />
      </>
    ),
    print: (
      <>
        <path d="M7 8V3h10v5M7 17H6a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1" />
        <path d="M7 14h10v7H7z" />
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

export default ExamOrganizerHomePage;
