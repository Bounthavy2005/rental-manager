import { useStore } from '../store/StoreContext';
import { PAGES } from '../store/pages';
import logo from '../assets/logo.jpeg';

export default function Sidebar() {
  const { ui, setPage, data, propertyName } = useStore();

  let className = 'sidebar';
  if (ui.isMobile) className += ui.drawerOpen ? ' mobile-open' : ' mobile-hidden';

  return (
    <aside className={className}>
      <div className="sidebar-brand">
        <img src={logo} alt="logo" />
        <div style={{ minWidth: 0 }}>
          <div className="name">{propertyName}</div>
          <div className="sub">ລະບົບຈັດການຫ້ອງເຊົ່າ</div>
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
      <div className="sidebar-admin">
        <div className="avatar" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>A</div>
        <div style={{ minWidth: 0 }}>
          <div className="name">{data.settings.adminName}</div>
          <div className="role">Admin</div>
        </div>
      </div>
    </aside>
  );
}
