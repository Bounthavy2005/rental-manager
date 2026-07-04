import { useStore } from '../store/StoreContext';
import { PAGES } from '../store/pages';
import logo from '../assets/logo.jpeg';

export default function Sidebar() {
  const { ui, setPage, data, propertyName, toggleAdminMenu, closeAdminMenu, logout } = useStore();

  let className = 'sidebar';
  if (ui.isMobile) className += ui.drawerOpen ? ' mobile-open' : ' mobile-hidden';

  return (
    <aside className={className}>
      <div className="sidebar-brand">
        <img src={logo} alt="logo" />
        <div style={{ minWidth: 0 }}>
          <div className="name">{propertyName}</div>
        </div>
      </div>
      <nav className="sidebar-nav">
        {PAGES.map(p => {
          const active = p.key === ui.page;
          return (
            <button key={p.key} className={'nav-btn' + (active ? ' active' : '')} onClick={() => setPage(p.key)}
              style={{ background: active ? 'var(--accent-soft)' : 'transparent', color: active ? 'var(--accent)' : 'var(--muted2)' }}>
              <span className="ic">{p.icon}</span>
              <span>{p.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="sidebar-admin-wrap">
        {ui.adminMenuOpen && <div className="admin-menu-overlay" onClick={closeAdminMenu}></div>}
        {ui.adminMenuOpen && (
          <div className="admin-menu pop">
            <button onClick={() => { setPage('settings'); closeAdminMenu(); }}>⚙️ ຕັ້ງຄ່າ</button>
            <button className="danger" onClick={logout}>🚪 ອອກຈາກລະບົບ</button>
          </div>
        )}
        <button className="sidebar-admin" onClick={toggleAdminMenu} style={{ cursor: 'pointer', border: 'none', background: 'transparent', color: 'inherit', width: '100%', textAlign: 'left' }}>
          <div className="avatar" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>A</div>
          <div style={{ minWidth: 0 }}>
            <div className="name">{data.settings.adminName}</div>
            <div className="role">Admin</div>
          </div>
        </button>
      </div>
    </aside>
  );
}
