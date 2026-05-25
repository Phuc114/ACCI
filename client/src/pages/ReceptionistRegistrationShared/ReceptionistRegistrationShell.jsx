import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '../../components/AppSidebar';
import LogoutModal from '../../components/LogoutModal';
import './ReceptionistRegistrationShell.css';

export function ReceptionistRegistrationShell({
  activeSidebar = 'Đăng ký',
  activeTab = 'Danh sách',
  title,
  breadcrumbs = [],
  subtitle,
  titleBadge,
  headerActions,
  children,
}) {
  const navigate = useNavigate();
  const [showLogout, setShowLogout] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const displayName = user.name || 'Nguyễn Thị Hường';
  const displayEmail = user.email || 'huong.nguyen@acci.edu.vn';
  const initials = useMemo(() => {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    return parts
      .slice(-2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  }, [displayName]);

  const sidebarItems = [
    { key: 'home', icon: 'home', label: 'Trang tổng quan', onClick: () => navigate('/home') },
    {
      key: 'register',
      icon: 'clipboard',
      label: 'Đăng ký',
      badge: '5',
      active: activeSidebar === 'Đăng ký',
      onClick: () => navigate('/register'),
    },
    { key: 'customer', icon: 'users', label: 'Khách hàng' },
    { key: 'candidate', icon: 'user', label: 'Thí sinh' },
    { key: 'reschedule', icon: 'refresh', label: 'Đổi lịch', badge: '3' },
    { key: 'schedule', icon: 'calendar', label: 'Lịch thi' },
  ];

  return (
    <div className="registration-shell">
      <AppSidebar
        variant="dashboard"
        brandSubtitle="Certification System"
        items={sidebarItems}
        onLogout={() => setShowLogout(true)}
        logoutLabel="Đăng xuất"
        version="v2.1.4 - May 2026"
        IconComponent={AppIcon}
      />

      <main className="registration-main">
        <header className="registration-topbar">
          <h1>Đăng ký</h1>
          <div className="registration-topbar-right">
            <button className="registration-alert-button" type="button" aria-label="Thông báo">
              <AppIcon name="bell" />
              <span className="registration-alert-dot" />
            </button>
            <div className="registration-profile-block">
              <div className="registration-profile-avatar">{initials || 'NH'}</div>
              <div className="registration-profile-copy">
                <strong>{displayName}</strong>
                <span>{displayEmail}</span>
              </div>
            </div>
          </div>
        </header>

        {false && <div className="registration-tabbar">
          <TabButton active={activeTab === 'Danh sách'} icon="list" label="Danh sách" onClick={() => navigate('/register')} />
          <TabButton active={activeTab === 'Chi tiết'} icon="eye" label="Chi tiết" onClick={() => navigate('/register/REG-0247')} />
          <TabButton active={activeTab === 'Tạo mới'} icon="plusCircle" label="Tạo mới" onClick={() => navigate('/register/new')} />
          <TabButton active={activeTab === 'Chỉnh sửa'} icon="edit" label="Chỉnh sửa" onClick={() => navigate('/register/REG-0247/edit')} />
        </div>}

        <div className="registration-content">
          {false && <div className="registration-breadcrumbs">
            {breadcrumbs.map((item, index) => (
              <React.Fragment key={`${item.label}-${index}`}>
                {item.to ? (
                  <button type="button" onClick={() => navigate(item.to)}>
                    {item.label}
                  </button>
                ) : (
                  <span className="current">{item.label}</span>
                )}
              </React.Fragment>
            ))}
          </div>}

          <section className="registration-page-head">
            <div className="registration-page-head-left">
              <button className="registration-back-button" type="button" onClick={() => navigate(-1)}>
                <AppIcon name="chevronLeft" />
              </button>
              <div>
                <div className="registration-title-row">
                  <h2>{title}</h2>
                  {titleBadge ? <span className={`registration-inline-badge ${titleBadge.className}`}>{titleBadge.label}</span> : null}
                </div>
                {subtitle ? <p>{subtitle}</p> : null}
              </div>
            </div>
            {headerActions ? <div className="registration-page-actions">{headerActions}</div> : null}
          </section>

          {children}
        </div>
      </main>

      {showLogout && (
        <LogoutModal
          onConfirm={() => {
            localStorage.removeItem('user');
            navigate('/');
          }}
          onCancel={() => setShowLogout(false)}
        />
      )}
    </div>
  );
}

function TabButton({ active = false, icon, label, onClick }) {
  return (
    <button className={`registration-tab-button ${active ? 'active' : ''}`.trim()} type="button" onClick={onClick}>
      <AppIcon name={icon} />
      <span>{label}</span>
    </button>
  );
}

export function AppIcon({ name }) {
  const icons = {
    home: <path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />,
    clipboard: (
      <>
        <rect x="6" y="4" width="12" height="17" rx="2" />
        <path d="M9 4.5h6a1.5 1.5 0 0 0-3 0 1.5 1.5 0 0 0-3 0ZM9 10h6M9 14h6" />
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
    bell: (
      <>
        <path d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5M21 12H9" />
      </>
    ),
    list: (
      <>
        <path d="M9 6h11M9 12h11M9 18h11" />
        <path d="M4 6h.01M4 12h.01M4 18h.01" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    plusCircle: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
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
    download: (
      <>
        <path d="M12 4v11" />
        <path d="m8 11 4 4 4-4" />
        <path d="M5 19h14" />
      </>
    ),
    printer: (
      <>
        <path d="M7 8V3h10v5M7 17H6a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-1" />
        <path d="M7 14h10v7H7z" />
      </>
    ),
    bank: (
      <>
        <path d="m3 10 9-6 9 6" />
        <path d="M4 10h16M6 10v7M10 10v7M14 10v7M18 10v7M3 21h18" />
      </>
    ),
    x: (
      <>
        <path d="m6 6 12 12M18 6 6 18" />
      </>
    ),
    more: (
      <>
        <path d="M12 5h.01M12 12h.01M12 19h.01" />
      </>
    ),
    check: <path d="m5 13 4 4L19 7" />,
    checkCircle: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12 2.2 2.2 4.8-5" />
      </>
    ),
    money: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="6" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 10v5M12 7h.01" />
      </>
    ),
  };

  return (
    <svg
      className="registration-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </svg>
  );
}

export function StatusBadge({ status }) {
  const classNameMap = {
    'Chờ thanh toán': 'warning',
    'Đã thanh toán': 'success',
    'Chờ phát hành': 'info',
    'Đã hủy': 'danger',
    'Đang xử lý': 'purple',
    'Còn 15': 'success',
    'Còn 20': 'success',
    'Còn 12': 'success',
    'Còn 1': 'danger',
    'Hết chỗ': 'danger',
    'Gần đầy': 'warning',
  };

  return <span className={`registration-status-badge ${classNameMap[status] || 'info'}`}>{status}</span>;
}

export function SectionCard({ title, icon, subtitle, children, className = '' }) {
  return (
    <section className={`registration-section-card ${className}`.trim()}>
      <div className="registration-section-head">
        <div className="registration-section-title">
          {icon ? <AppIcon name={icon} /> : null}
          <div>
            <strong>{title}</strong>
            {subtitle ? <span>{subtitle}</span> : null}
          </div>
        </div>
      </div>
      <div className="registration-section-body">{children}</div>
    </section>
  );
}
