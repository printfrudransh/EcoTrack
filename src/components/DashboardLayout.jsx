import React, { useState } from 'react';
import { Menu, Leaf } from 'lucide-react';
import Sidebar from './Sidebar';
import TrackActivitiesDashboard from './TrackActivitiesDashboard';
import CampaignsPage from './CampaignsPage';
import ReportIssuePage from './ReportIssuePage';
import SettingsPage from './SettingsPage';
import ImpactPlaceholder from './ImpactPlaceholder';
import LeaderboardPlaceholder from './LeaderboardPlaceholder';

export default function DashboardLayout({
  user,
  onLogout,
  onNavigateToPublic,
  onToast,
  isDarkMode = false,
  onToggleTheme,
  onThemeChange,
  activeTab: externalTab,
  onSelectTab: externalSetTab,
}) {
  const [internalActiveTab, setInternalActiveTab] = useState('activities');
  const activeTab = externalTab !== undefined ? externalTab : internalActiveTab;
  const setActiveTab = externalSetTab || setInternalActiveTab;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className={`min-h-screen w-full flex relative overflow-x-hidden font-['Plus_Jakarta_Sans',sans-serif] transition-colors duration-200 ${
      isDarkMode
        ? 'bg-[#0A1B14] text-[#E2E8F0]'
        : 'bg-[#F8FAF7] text-[#1E293B]'
    }`}>

      {/* 1. Left Clean Fixed Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={onLogout}
        onNavigateToPublic={onNavigateToPublic}
        user={user}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        isDarkMode={isDarkMode}
        onToggleTheme={onToggleTheme}
      />

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 lg:pl-[240px] xl:pl-[260px] flex flex-col min-h-screen w-full">

        {/* Mobile Header Bar */}
        <header className={`lg:hidden w-full border-b px-5 py-3.5 flex items-center justify-between sticky top-0 z-30 transition-colors ${
          isDarkMode
            ? 'bg-[#0D241B] border-[#183B2E]'
            : 'bg-white border-[#E5E9E5]'
        }`}>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 -ml-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-white/10 cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#16A34A] text-white flex items-center justify-center">
                <Leaf className="w-4 h-4 fill-white" />
              </div>
              <span className={`font-extrabold font-['Outfit'] text-lg ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}>
                EcoTrack
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onNavigateToPublic}
              className={`text-xs font-semibold px-3 py-1 rounded-full border transition-colors ${
                isDarkMode
                  ? 'border-[#1E4336] text-[#4ADE80] hover:bg-[#122E23]'
                  : 'border-[#16A34A]/30 text-[#16A34A] hover:bg-white'
              }`}
            >
              Public Site
            </button>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-7 lg:p-9 max-w-[1600px] w-full mx-auto">
          {activeTab === 'activities' && (
            <TrackActivitiesDashboard user={user} onToast={onToast} isDarkMode={isDarkMode} />
          )}
          {activeTab === 'campaigns' && (
            <CampaignsPage user={user} onToast={onToast} isDarkMode={isDarkMode} />
          )}
          {activeTab === 'report-issue' && (
            <ReportIssuePage user={user} onToast={onToast} isDarkMode={isDarkMode} />
          )}
          {activeTab === 'impact' && (
            <ImpactPlaceholder user={user} isDarkMode={isDarkMode} onNavigateToTab={setActiveTab} />
          )}
          {activeTab === 'leaderboard' && (
            <LeaderboardPlaceholder
              user={user}
              isDarkMode={isDarkMode}
              onNavigateToLogActivity={() => setActiveTab('activities')}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsPage
              user={user}
              isDarkMode={isDarkMode}
              onThemeChange={onThemeChange}
              onNavigateToTab={setActiveTab}
              onToast={onToast}
            />
          )}
        </main>
      </div>
    </div>
  );
}
