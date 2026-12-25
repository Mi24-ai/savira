import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BrainCircuit,
  FileText,
  LayoutDashboard,
  Leaf,
  LineChart,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { api, setSessionToken, type AuthSession } from './lib/api';
import type {
  Business,
  DashboardPayload,
  PeriodFilter,
  ReportRecord,
  ResourceEntry,
  UserProfile,
} from './shared/types';
import { AuthPage } from './components/AuthPage';
import { BrandLogo } from './components/BrandLogo';
import { LandingPage } from './components/LandingPage';
import { AiAnalyticsView } from './components/views/AiAnalyticsView';
import { DashboardOverview } from './components/views/DashboardOverview';
import { ForecastingView } from './components/views/ForecastingView';
import { ReportsView } from './components/views/ReportsView';
import { ResourceMonitoringView } from './components/views/ResourceMonitoringView';
import { SavingsImpactView } from './components/views/SavingsImpactView';
import { SettingsView } from './components/views/SettingsView';

type AppRoute = 'landing' | 'auth' | 'app';
type WorkspaceView =
  | 'dashboard'
  | 'monitoring'
  | 'ai-analytics'
  | 'forecasting'
  | 'savings'
  | 'reports'
  | 'settings';

const NAV_ITEMS: Array<{ id: WorkspaceView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'monitoring', label: 'Resource Monitoring', icon: Activity },
  { id: 'ai-analytics', label: 'AI Analytics', icon: BrainCircuit },
  { id: 'forecasting', label: 'Forecasting', icon: LineChart },
  { id: 'savings', label: 'Savings & Impact', icon: Leaf },
  { id: 'reports', label: 'Report & Export', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [activeView, setActiveView] = useState<WorkspaceView>('dashboard');
  const [period, setPeriod] = useState<PeriodFilter>('30d');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [entries, setEntries] = useState<ResourceEntry[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);

  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async (selectedPeriod: PeriodFilter) => {
    setLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      const [dashRes, resList, repList] = await Promise.all([
        api.getDashboard(selectedPeriod),
        api.getResources('all'),
        api.getReports(),
      ]);
      setDashboard(dashRes);
      setBusiness(dashRes.business);
      setUser(dashRes.user);
      setEntries(resList.entries);
      setReports(repList.reports);
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Gagal memuat data operasional.'
      );
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  const handleAuthenticated = useCallback(
    async (session: AuthSession) => {
      setSessionToken(session.token);
      setUser(session.user);
      setBusiness(session.business);
      setActiveView('dashboard');
      setRoute('app');
      await loadWorkspaceData(period);
    },
    [loadWorkspaceData, period]
  );

  const handleExploreDemo = useCallback(async () => {
    setDemoLoading(true);
    setDemoError(null);
    try {
      const session = await api.startDemo();
      await handleAuthenticated(session);
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Gagal membuka mode demo.');
    } finally {
      setDemoLoading(false);
    }
  }, [handleAuthenticated]);

  // Support ?autostart=1 to jump straight into demo workspace
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      void handleExploreDemo();
    }
  }, [handleExploreDemo]);

  const handlePeriodChange = async (next: PeriodFilter) => {
    setPeriod(next);
    await loadWorkspaceData(next);
  };

  const handleLogout = () => {
    setSessionToken(null);
    setUser(null);
    setBusiness(null);
    setDashboard(null);
    setEntries([]);
    setReports([]);
    setRoute('landing');
    setMobileMenuOpen(false);
  };

  const handleNavigate = (view: string) => {
    setActiveView(view as WorkspaceView);
    setMobileMenuOpen(false);
  };

  if (route === 'landing') {
    return (
      <LandingPage
        onGetStarted={() => {
          setAuthInitialMode('register');
          setRoute('auth');
        }}
        onExploreDemo={() => void handleExploreDemo()}
        demoLoading={demoLoading}
        demoError={demoError}
        onDismissDemoError={() => setDemoError(null)}
      />
    );
  }

  if (route === 'auth') {
    return (
      <AuthPage
        initialMode={authInitialMode}
        onBack={() => setRoute('landing')}
        onAuthenticated={(session) => void handleAuthenticated(session)}
      />
    );
  }

  const activeNavLabel = NAV_ITEMS.find((i) => i.id === activeView)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-navy z-20">
        <div className="h-16 px-6 flex items-center bg-white border-b border-r border-line">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="cursor-pointer focus-visible:outline-2 rounded-md"
          >
            <BrandLogo />
          </button>
        </div>

        <nav aria-label="Menu aplikasi" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white/10 text-white font-semibold'
                    : 'text-ice/75 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-gold' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          {business && (
            <div className="px-2 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="w-9 h-9 shrink-0 rounded-full bg-gold text-navy text-xs font-bold flex items-center justify-center"
              >
                {initials(user?.name ?? business.name)}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{business.name}</p>
                <p className="text-[11px] text-ice/70 truncate">
                  {user?.name ?? 'Pengguna'} · {business.isDemo ? 'Demo Mode' : business.businessType}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-ice/75 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-navy-deep/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[82vw] bg-navy h-full flex flex-col z-50">
            <div className="h-16 px-5 flex items-center justify-between bg-white border-b border-line">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="p-2 text-navy cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Menu seluler" className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/10 text-white font-semibold'
                        : 'text-ice/75 hover:bg-white/5'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-gold' : ''}`} />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-white bg-white/10 rounded-lg cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 h-16 bg-white/92 backdrop-blur border-b border-line px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-navy cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-muted hidden sm:inline truncate">
                {business?.name ?? 'SAVIRA'}
              </span>
              <span className="text-faint hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-navy truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {business?.isDemo && (
              <span className="hidden sm:inline text-xs font-semibold text-navy bg-gold-soft px-2.5 py-1 rounded-md whitespace-nowrap">
                Demo Data
              </span>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('monitoring')}
              className="px-3.5 py-2 text-xs font-semibold text-navy bg-gold rounded-lg hover:bg-gold-hover transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              + Input Data
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {workspaceError && (
            <div
              role="alert"
              className="mb-6 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center justify-between gap-4"
            >
              <span>{workspaceError}</span>
              <button
                type="button"
                onClick={() => void loadWorkspaceData(period)}
                className="text-xs font-semibold underline cursor-pointer shrink-0"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {loadingWorkspace && !dashboard ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-32 bg-white border border-line shadow-card rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : dashboard && business && user ? (
            <>
              {activeView === 'dashboard' && (
                <DashboardOverview
                  data={dashboard}
                  period={period}
                  onPeriodChange={(p) => void handlePeriodChange(p)}
                  onNavigate={handleNavigate}
                />
              )}
              {activeView === 'monitoring' && (
                <ResourceMonitoringView
                  business={business}
                  entries={entries}
                  anomalies={dashboard.anomalies}
                  onRefresh={() => loadWorkspaceData(period)}
                />
              )}
              {activeView === 'ai-analytics' && (
                <AiAnalyticsView
                  totalEntries={dashboard.totalEntries}
                  anomalies={dashboard.anomalies}
                  recommendations={dashboard.recommendations}
                  isDemo={business.isDemo}
                  onRefresh={() => loadWorkspaceData(period)}
                />
              )}
              {activeView === 'forecasting' && (
                <ForecastingView isDemo={business.isDemo} />
              )}
              {activeView === 'savings' && (
                <SavingsImpactView
                  business={business}
                  savings={dashboard.savings}
                  onNavigateSettings={() => handleNavigate('settings')}
                />
              )}
              {activeView === 'reports' && (
                <ReportsView
                  dashboard={dashboard}
                  entries={entries}
                  reports={reports}
                  onRefresh={() => loadWorkspaceData(period)}
                />
              )}
              {activeView === 'settings' && (
                <SettingsView
                  business={business}
                  user={user}
                  onUpdated={async () => {
                    await loadWorkspaceData(period);
                  }}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
