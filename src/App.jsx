import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase.js';
import { Layout } from './components/Layout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { AssetsPage } from './pages/AssetsPage.jsx';
import { AssetDetailPage } from './pages/AssetDetailPage.jsx';
import { IssuesPage } from './pages/IssuesPage.jsx';
import { IssueDetailPage } from './pages/IssueDetailPage.jsx';
import { ScheduledMaintenancePage } from './pages/ScheduledMaintenancePage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { TechniciansPage } from './pages/TechniciansPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { PublicAssetPage } from './pages/PublicAssetPage.jsx';
import { Spinner } from './components/ui/EmptyState.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState('dashboard');
  const [openAssetId, setOpenAssetId] = useState(null);
  const [openIssueId, setOpenIssueId] = useState(null);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
      setLoading(false);
    })();
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user || null));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (user) loadCount(); }, [user, page]);

  const loadCount = async () => {
    const { count } = await supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('is_read', false);
    setNotificationCount(count || 0);
  };

  const nav = (p) => { setPage(p); setOpenAssetId(null); setOpenIssueId(null); };
  const openAsset = (id) => { setOpenAssetId(id); setPage('assets'); };
  const openIssue = (id) => { setOpenIssueId(id); setPage('issues'); };

  if (loading) return <div className="flex h-screen items-center justify-center"><Spinner size="lg" /></div>;
  if (window.location.hash.startsWith('#/asset/')) return <PublicAssetPage />;
  if (!user) return <LoginPage onAuthed={async () => { const { data: { session } } = await supabase.auth.getSession(); setUser(session?.user); }} />;

  let content;
  switch (page) {
    case 'dashboard': content = <DashboardPage onNavigate={nav} onOpenAsset={openAsset} />; break;
    case 'assets': content = openAssetId ? <AssetDetailPage assetId={openAssetId} onBack={() => setOpenAssetId(null)} /> : <AssetsPage onOpenAsset={openAsset} />; break;
    case 'issues': content = openIssueId ? <IssueDetailPage issueId={openIssueId} onBack={() => setOpenIssueId(null)} onOpenAsset={openAsset} /> : <IssuesPage onOpenIssue={openIssue} onOpenAsset={openAsset} />; break;
    case 'scheduled': content = <ScheduledMaintenancePage onOpenAsset={openAsset} />; break;
    case 'notifications': content = <NotificationsPage onOpenAsset={openAsset} />; break;
    case 'technicians': content = <TechniciansPage />; break;
    case 'settings': content = <SettingsPage user={user} />; break;
    case 'analytics': content = <AnalyticsPage />; break;
    default: content = <DashboardPage onNavigate={nav} onOpenAsset={openAsset} />;
  }
  return <Layout currentPage={page} onNavigate={nav} user={user} onSignOut={() => setUser(null)} notificationCount={notificationCount}>{content}</Layout>;
}
