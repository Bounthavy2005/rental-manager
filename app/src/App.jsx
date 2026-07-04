import { StoreProvider } from './store/StoreContext';
import Shell from './components/Shell';

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
