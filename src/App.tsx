import { BagDrawer } from './components/BagDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { LandingPage } from './pages/LandingPage';
import { ProductPage } from './pages/ProductPage';
import { ShopPage } from './pages/ShopPage';
import { UserDashboard } from './pages/UserDashboard';

function AppShell() {
  const { route } = useStore();

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />
      <Header />
      <main>
        {route === 'home' && <LandingPage />}
        {route === 'shop' && <ShopPage />}
        {route === 'product' && <ProductPage />}
        {route === 'checkout' && <CheckoutPage />}
        {route === 'auth' && <AuthPage />}
        {route === 'account' && <UserDashboard />}
        {route === 'admin' && <AdminDashboard />}
      </main>
      <Footer />
      <BagDrawer />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
