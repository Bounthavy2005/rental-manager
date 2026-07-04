import { useStore } from '../store/StoreContext';
import { PAGES } from '../store/pages';

export default function Topbar() {
  const { ui, openDrawer } = useStore();
  const cur = PAGES.find(p => p.key === ui.page) || PAGES[0];

  return (
    <header className={'topbar' + (ui.isMobile ? ' mobile' : '')}>
      {ui.isMobile && (
        <button className="menu-btn" aria-label="menu" onClick={openDrawer}>☰</button>
      )}
      <div className="topbar-title">
        <span className="ic">{cur.icon}</span>
        <span className="txt">{cur.label}</span>
      </div>
    </header>
  );
}
