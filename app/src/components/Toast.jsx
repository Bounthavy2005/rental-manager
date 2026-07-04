import { useStore } from '../store/StoreContext';

export default function Toast() {
  const { ui } = useStore();
  if (!ui.toast) return null;
  return <div className="toast">{ui.toast}</div>;
}
