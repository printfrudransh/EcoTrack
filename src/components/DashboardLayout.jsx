import React, { useState } from 'react';
import { Menu, Leaf, Globe } from 'lucide-react';
import Sidebar from './Sidebar';
import TrackActivitiesDashboard from './TrackActivitiesDashboard';
import CampaignsPlaceholder from './CampaignsPlaceholder';
import ImpactPlaceholder from './ImpactPlaceholder';
import LeaderboardPlaceholder from './LeaderboardPlaceholder';

export default function DashboardLayout({ user, onLogout, onNavigateToPublic, onToast }) {
  const [activeTab, setActiveTab] = useState('activities');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen w-full bg-[#F8FAF7] text-[#1E293B] flex relative overflow-x-hidden font-['Plus_Jakarta_Sans',sans-serif]">
      
      {/* 1. Left Clean Fixed Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={onLogout}
        onNavigateToPublic={onNavigateToPublic}
        user={user}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 lg:pl-[240px] xl:pl-[260px] flex flex-col min-h-screen w-full">
        
        {/* Mobile Header Bar */}
        <header className="lg:hidden w-full bg-white border-b border-[#E5E9E5] px-5 py-3.5 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-1.5 -ml-1.5 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 cursor-pointer"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#16A34A] text-white flex items-center justify-center">
                <Leaf className="w-4 h-4 fill-white" />
              </div>
              <span className="font-extrabold text-[#0F392B] font-['Outfit'] text-lg">
                EcoTrack
              </span>
            </div>
          </div>

          <button
            onClick={onNavigateToPublic}
            className="text-xs font-semibold text-[#16A34A] hover:text-[#0F392B] px-3 py-1 rounded-full border border-[#16A34A]/30 bg-white"
          >
            Public Site
          </button>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-7 lg:p-9 max-w-[1600px] w-full mx-auto">
          {activeTab === 'activities' && (
            <TrackActivitiesDashboard onToast={onToast} />
          )}
          {activeTab === 'campaigns' && (
            <CampaignsPlaceholder onToast={onToast} />
          )}
          {activeTab === 'impact' && (
            <ImpactPlaceholder />
          )}
          {activeTab === 'leaderboard' && (
            <LeaderboardPlaceholder />
          )}
        </main>
      </div>
    </div>
  );
}
