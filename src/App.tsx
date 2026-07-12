import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './lib/auth';
import { AuthPage } from './pages/AuthPage';
import { Layout, type Page } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { AssetsPage } from './pages/AssetsPage';
import { AssetDetail } from './pages/AssetDetail';
import { IssuesPage } from './pages/IssuesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { PublicAssetPage } from './pages/PublicAssetPage';
import { ScheduledMaintenancePage } from './pages/ScheduledMaintenancePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { Spinner } from './components/ui/EmptyState';

type Route =
  | { name: 'public'; code: string }
  | { name: 'app'; page: Page; assetId?: string };

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('public/')) {
    const code = decodeURIComponent(hash.replace('public/', ''));
    return { name: 'public', code };
  }
  if (hash.startsWith('asset/')) {
    const assetId = hash.replace('asset/', '');
    return { name: 'app', page: 'assets', assetId };
  }
  const validPages: Page[] = ['dashboard', 'assets', 'issues', 'analytics', 'scheduled', 'notifications'];
  const page = validPages.includes(hash as Page) ? (hash as Page) : 'dashboard';
  return { name: 'app', page };
}

function navigate(route: Route) {
  if (route.name === 'public') {
    window.location.hash = `/public/${encodeURIComponent(route.code)}`;
  } else if (route.assetId) {
    window.location.hash = `/asset/${route.assetId}`;
  } else {
    window.location.hash = `/${route.page}`;
  }
}

function AppContent() {
  const { session, loading } = useAuth();
  const [route, setRoute] = useState<Route>(parseHash());
  const [newAssetTrigger, setNewAssetTrigger] = useState<number | null>(null);

  useEffect(() => {
    const handler = () => setRoute(parseHash());
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  // Public route — no auth needed
  if (route.name === 'public') {
    return <PublicAssetPage code={route.code} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  const handleNavigate = (page: Page) => {
    navigate({ name: 'app', page });
  };

  const handleOpenAsset = (assetId: string) => {
    navigate({ name: 'app', page: 'assets', assetId });
    setRoute({ name: 'app', page: 'assets', assetId });
  };

  const handleNewAsset = () => {
    if (route.page !== 'assets') {
      navigate({ name: 'app', page: 'assets' });
      setRoute({ name: 'app', page: 'assets' });
    }
    setNewAssetTrigger(Date.now());
  };

  const handleBack = () => {
    navigate({ name: 'app', page: 'assets' });
    setRoute({ name: 'app', page: 'assets' });
  };

  let content;
  if (route.assetId) {
    content = <AssetDetail assetId={route.assetId} onBack={handleBack} />;
  } else {
    switch (route.page) {
      case 'dashboard':
        content = <Dashboard onNavigate={handleNavigate} onOpenAsset={handleOpenAsset} onNewAsset={handleNewAsset} />;
        break;
      case 'assets':
        content = <AssetsPage onOpenAsset={handleOpenAsset} externalNewAsset={newAssetTrigger ? { trigger: newAssetTrigger } : null} />;
        break;
      case 'issues':
        content = <IssuesPage onOpenAsset={handleOpenAsset} />;
        break;
      case 'analytics':
        content = <AnalyticsPage />;
        break;
      case 'scheduled':
        content = <ScheduledMaintenancePage onOpenAsset={handleOpenAsset} />;
        break;
      case 'notifications':
        content = <NotificationsPage onOpenAsset={handleOpenAsset} />;
        break;
      default:
        content = <Dashboard onNavigate={handleNavigate} onOpenAsset={handleOpenAsset} onNewAsset={handleNewAsset} />;
    }
  }

  return (
    <Layout current={route.assetId ? 'assets' : route.page} onNavigate={handleNavigate}>
      {content}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
