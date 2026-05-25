import React from 'react';
import './AppSidebar.css';

const VARIANT_CLASS_MAP = {
  dashboard: {
    aside: 'dashboard-sidebar',
    brand: 'brand-bar',
    brandMark: 'brand-mark',
    brandCopy: 'brand-copy',
    nav: 'sidebar-nav',
    button: 'sidebar-button',
    buttonLeft: 'sidebar-button-left',
    badge: 'sidebar-badge',
    footer: 'sidebar-footer',
    logout: 'sidebar-logout',
    version: 'sidebar-version',
  },
  registration: {
    aside: 'dashboard-sidebar',
    brand: 'brand-bar',
    brandMark: 'brand-mark',
    brandCopy: 'brand-copy',
    nav: 'sidebar-nav',
    button: 'sidebar-button',
    buttonLeft: 'sidebar-button-left',
    badge: 'sidebar-badge',
    footer: 'sidebar-footer',
    logout: 'sidebar-logout',
    version: 'sidebar-version',
  },
};

function AppSidebarButton({ classes, active = false, icon, label, onClick, IconComponent }) {
  return (
    <button className={`${classes.button} ${active ? 'active' : ''}`.trim()} type="button" onClick={onClick}>
      <span className={classes.buttonLeft}>
        <IconComponent name={icon} />
        <span>{label}</span>
      </span>
    </button>
  );
}

function AppSidebar({
  variant = 'dashboard',
  brandTitle = 'ACCI Testing',
  brandSubtitle,
  items = [],
  onLogout,
  logoutLabel = 'Dang xuat',
  version,
  IconComponent,
}) {
  const classes = VARIANT_CLASS_MAP[variant] || VARIANT_CLASS_MAP.dashboard;

  return (
    <aside className={classes.aside}>
      <div className={classes.brand}>
        <div className={classes.brandMark}>A</div>
        <div className={classes.brandCopy}>
          <strong>{brandTitle}</strong>
          {brandSubtitle ? <span>{brandSubtitle}</span> : null}
        </div>
      </div>

      <nav className={classes.nav}>
        {items.map((item) => (
          <AppSidebarButton
            key={item.key || item.label}
            classes={classes}
            active={item.active}
            icon={item.icon}
            label={item.label}
            onClick={item.onClick}
            IconComponent={IconComponent}
          />
        ))}
      </nav>

      <div className={classes.footer}>
        <button className={classes.logout} type="button" onClick={onLogout}>
          <IconComponent name="logout" />
          <span>{logoutLabel}</span>
        </button>
        {version ? <span className={classes.version}>{version}</span> : null}
      </div>
    </aside>
  );
}

export default AppSidebar;
