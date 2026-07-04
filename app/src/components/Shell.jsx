import { useStore } from '../store/StoreContext';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import Toast from './Toast';
import Dashboard from '../pages/Dashboard';
import Buildings from '../pages/Buildings';
import Rooms from '../pages/Rooms';
import Tenants from '../pages/Tenants';
import Invoice from '../pages/Invoice';
import Payment from '../pages/Payment';
import Report from '../pages/Report';
import Settings from '../pages/Settings';

const PAGE_COMPONENTS = {
  dashboard: Dashboard, buildings: Buildings, rooms: Rooms, tenants: Tenants,
  invoice: Invoice, payment: Payment, report: Report, settings: Settings,
};

export default function Shell() {
  const { ui, closeDrawer } = useStore();
  const Page = PAGE_COMPONENTS[ui.page] || Dashboard;

  return (
    <div className="app-shell">
      <Sidebar />
      {ui.isMobile && ui.drawerOpen && <div className="overlay" onClick={closeDrawer}></div>}
      <div className="main-col">
        <Topbar />
        <main className="content">
          <Page />
        </main>
      </div>
      <Modal />
      <ConfirmDialog />
      <Toast />
    </div>
  );
}
