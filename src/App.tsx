import { useCallback, useEffect, useMemo, useState } from 'react';
import { IssueDetailModal } from './components/IssueDetailModal';
import { Navbar } from './components/Navbar';
import { SettingsModal } from './components/SettingsModal';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { DEMO_ACCOUNTS } from './data/seedData.js';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CityMapPage } from './pages/CityMapPage';
import { EmergencyDirectoryPage } from './pages/EmergencyDirectoryPage';
import { EnvironmentPage } from './pages/EnvironmentPage';
import { HomePage } from './pages/HomePage';
import { MobilityPage } from './pages/MobilityPage';
import { MyReportsPage } from './pages/MyReportsPage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { WeatherSolarPage } from './pages/WeatherSolarPage';
import {
  confirmIssue,
  createIssue,
  detectHotspots,
  fetchEmergencyResources,
  fetchIssues,
  fetchMobilityAlerts,
  resetDemoData,
  updateIssueAdmin,
} from './services/api.js';
import type {
  CivicIssue,
  DemoAccount,
  EmergencyResource,
  IssueCategory,
  IssueSeverity,
  IssueStatus,
  MobilityAlert,
  PageId,
  UserRole,
} from './types/citysphere';

function CitySphereShell() {
  const { t } = useSettings();
  const [activePage, setActivePage] = useState<PageId>('home');
  const [currentRole, setCurrentRole] = useState<UserRole>('citizen');
  const [issues, setIssues] = useState<CivicIssue[]>([]);
  const [mobilityAlerts, setMobilityAlerts] = useState<MobilityAlert[]>([]);
  const [emergencyResources, setEmergencyResources] = useState<EmergencyResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [adminFocusedIssueId, setAdminFocusedIssueId] = useState<string | null>(null);
  const [mapCategoryFilter, setMapCategoryFilter] = useState<string>('all');
  const [newlyCreatedId, setNewlyCreatedId] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const currentAccount: DemoAccount =
    currentRole === 'admin'
      ? (DEMO_ACCOUNTS.admin as DemoAccount)
      : (DEMO_ACCOUNTS.citizen as DemoAccount);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedIssues, loadedMobility, loadedEmergency] = await Promise.all([
        fetchIssues(),
        fetchMobilityAlerts(),
        fetchEmergencyResources(),
      ]);
      setIssues(loadedIssues as CivicIssue[]);
      setMobilityAlerts(loadedMobility as MobilityAlert[]);
      setEmergencyResources(loadedEmergency as EmergencyResource[]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const hotspots = useMemo(() => detectHotspots(issues), [issues]);

  const selectedIssue = useMemo(
    () => issues.find((i) => i.id === selectedIssueId) || null,
    [issues, selectedIssueId]
  );

  const handleResetDemo = async () => {
    resetDemoData();
    setSelectedIssueId(null);
    setAdminFocusedIssueId(null);
    setNewlyCreatedId(null);
    setMapCategoryFilter('all');
    await loadAllData();
    setResetNotice('Demo data restored to initial 10 Bhubaneswar reports.');
    setTimeout(() => setResetNotice(null), 4000);
  };

  const handleSubmitIssue = async (payload: {
    category: IssueCategory;
    title: string;
    description: string;
    severity: IssueSeverity;
    lat: number;
    lng: number;
    locationLabel: string;
    photoUrl: string | null;
  }) => {
    const created = (await createIssue(payload, DEMO_ACCOUNTS.citizen)) as CivicIssue;
    await loadAllData();
    return created;
  };

  const handleConfirmIssue = async (id: string) => {
    await confirmIssue(id);
    await loadAllData();
  };

  const handleAdminUpdate = async (
    id: string,
    updates: { department: string; status: IssueStatus; note: string }
  ) => {
    const updated = (await updateIssueAdmin(id, updates, currentAccount)) as CivicIssue;
    await loadAllData();
    return updated;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activePage={activePage}
        onNavigate={(page) => {
          if (page === 'map') setMapCategoryFilter('all');
          setActivePage(page);
        }}
        currentRole={currentRole}
        currentAccount={currentAccount}
        onSwitchRole={setCurrentRole}
        onResetDemo={handleResetDemo}
        onOpenSettings={() => setSettingsOpen(true)}
        resetNotice={resetNotice}
      />

      <main className="flex-1">
        {loading && issues.length === 0 ? (
          <div className="mx-auto max-w-[1440px] px-6 py-12 text-sm text-slate-500">
            Loading CitySphere prototype data...
          </div>
        ) : (
          <>
            {activePage === 'home' && (
              <HomePage
                issues={issues}
                hotspots={hotspots}
                currentRole={currentRole}
                onNavigate={setActivePage}
                onNavigateMapCategory={(cat) => {
                  setMapCategoryFilter(cat);
                  setActivePage('map');
                }}
                onSwitchRole={setCurrentRole}
              />
            )}

            {activePage === 'report' && (
              <ReportIssuePage
                issues={issues}
                currentAccount={DEMO_ACCOUNTS.citizen as DemoAccount}
                onSubmitIssue={handleSubmitIssue}
                onSuccessRedirect={(createdId) => {
                  setNewlyCreatedId(createdId);
                  setActivePage('my-reports');
                }}
              />
            )}

            {activePage === 'map' && (
              <CityMapPage
                issues={issues}
                hotspots={hotspots}
                selectedIssueId={selectedIssueId}
                initialCategoryFilter={mapCategoryFilter}
                onSelectIssue={(issue) => setSelectedIssueId(issue.id)}
              />
            )}

            {activePage === 'my-reports' && (
              <MyReportsPage
                issues={issues}
                currentRole={currentRole}
                newlyCreatedId={newlyCreatedId}
                onDismissBanner={() => setNewlyCreatedId(null)}
                onSelectIssue={(issue) => setSelectedIssueId(issue.id)}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'admin' && (
              <AdminDashboardPage
                issues={issues}
                currentRole={currentRole}
                currentAccount={currentAccount}
                initialSelectedId={adminFocusedIssueId}
                onSwitchRole={setCurrentRole}
                onAdminUpdate={handleAdminUpdate}
                onSelectIssueModal={(issue) => setSelectedIssueId(issue.id)}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'mobility' && <MobilityPage alerts={mobilityAlerts} />}

            {activePage === 'environment' && (
              <EnvironmentPage
                issues={issues}
                onSelectIssue={(issue) => setSelectedIssueId(issue.id)}
              />
            )}

            {activePage === 'emergency' && (
              <EmergencyDirectoryPage resources={emergencyResources} />
            )}

            {activePage === 'weather-solar' && <WeatherSolarPage />}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-5 sm:px-6 mt-12">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <strong className="text-slate-800">CitySphere</strong> · Citizen-First Smart City Coordination Prototype · Bhubaneswar Pilot Demo
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActivePage('report')}
              className="hover:text-slate-900"
            >
              {t('nav.report')}
            </button>
            <button
              type="button"
              onClick={() => setActivePage('map')}
              className="hover:text-slate-900"
            >
              {t('nav.map')}
            </button>
            <button
              type="button"
              onClick={() => setActivePage('admin')}
              className="hover:text-slate-900"
            >
              {t('nav.admin')}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="font-medium text-indigo-700 hover:text-indigo-900"
            >
              {t('nav.settings')}
            </button>
          </div>
        </div>
      </footer>

      <IssueDetailModal
        issue={selectedIssue}
        onClose={() => setSelectedIssueId(null)}
        onSelectRelatedId={(relatedId) => setSelectedIssueId(relatedId)}
        onConfirmIssue={handleConfirmIssue}
        currentRole={currentRole}
        onOpenInAdmin={(issueId) => {
          setSelectedIssueId(null);
          setAdminFocusedIssueId(issueId);
          setActivePage('admin');
        }}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        currentRole={currentRole}
        onSwitchRole={setCurrentRole}
        onResetDemo={handleResetDemo}
      />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <CitySphereShell />
    </SettingsProvider>
  );
}
