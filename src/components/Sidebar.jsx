import React from 'react';
import {
  Leaf,
  Megaphone,
  AlertTriangle,
  BarChart2,
  Trophy,
  Settings,
  LogOut,
  User,
  Globe,
  X,
  Sun,
  Moon
} from 'lucide-react';
import sidebarBotanicalImg from '../assets/sidebar-botanical.jpg';

export default function Sidebar({
  activeTab,
  onSelectTab,
  onLogout,
  onNavigateToPublic,
  user,
  mobileOpen,
  onCloseMobile,
  isDarkMode = false,
  onToggleTheme
}) {
  const navItems = [
    { id: 'activities', label: 'Track Activities', icon: Leaf },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
    { id: 'report-issue', label: 'Report an Issue', icon: AlertTriangle },
    { id: 'impact', label: 'Impact', icon: BarChart2 },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleTabClick = (id) => {
    onSelectTab?.(id);
    if (window.location.hash !== `#${id}`) {
      window.location.hash = id;
    }
    onCloseMobile?.();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Main Left Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-[240px] xl:w-[260px] z-50 flex flex-col justify-between transition-all duration-300 ease-in-out font-['Plus_Jakarta_Sans',sans-serif] ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${
          isDarkMode
            ? 'bg-[#0D241B] border-r border-[#183B2E] text-[#E2E8F0]'
            : 'bg-white border-r border-[#E5E9E5] text-[#1E293B]'
        }`}
      >
        {/* Top Header & Brand */}
        <div className="p-5 sm:p-6 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#22C55E] to-[#15803D] flex items-center justify-center text-white shadow-[0_3px_10px_rgba(34,197,94,0.3)]">
                <Leaf className="w-5 h-5 fill-white" />
              </div>
              <div>
                <span className={`text-xl font-extrabold font-['Outfit'] block tracking-tight ${
                  isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
                }`}>
                  EcoTrack
                </span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white lg:hidden cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="mt-6 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all text-left cursor-pointer ${
                    isActive
                      ? isDarkMode
                        ? 'bg-[#16382B] text-[#4ADE80] font-semibold shadow-xs'
                        : 'bg-[#E8F8EE] text-[#15803D] font-semibold shadow-xs'
                      : isDarkMode
                        ? 'text-[#94A3B8] hover:bg-[#122E23] hover:text-[#ECFDF5]'
                        : 'text-[#475569] hover:bg-gray-50 hover:text-[#0F392B]'
                  }`}
                >
                  <Icon className={`w-4 h-4 flex-shrink-0 ${
                    isActive
                      ? isDarkMode
                        ? 'text-[#4ADE80] fill-[#4ADE80]/20'
                        : 'text-[#16A34A] fill-[#16A34A]/20'
                      : 'text-gray-400'
                  }`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Botanical Artwork, Tagline, Theme Toggle & User Info */}
        <div className="relative mt-auto">

          {/* Environmental Campus Artwork in bottom corner */}
          <div className="relative h-32 w-full overflow-hidden flex flex-col justify-end p-5">
            <img
              src={sidebarBotanicalImg}
              alt="Campus greenery illustration"
              className="absolute inset-0 w-full h-full object-cover object-bottom opacity-15 pointer-events-none"
            />
            {/* Gradient overlay for readability */}
            <div className={`absolute inset-0 pointer-events-none ${
              isDarkMode
                ? 'bg-gradient-to-t from-[#0D241B] via-[#0D241B]/80 to-transparent'
                : 'bg-gradient-to-t from-white via-white/80 to-transparent'
            }`} />

            {/* Green Tagline matching reference image */}
            <div className="relative z-10 leading-tight">
              <span className={`block text-base xl:text-lg font-black font-['Outfit'] tracking-tight ${
                isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
              }`}>
                Greener People
              </span>
              <span className="block text-base xl:text-lg font-black text-[#16A34A] font-['Outfit'] tracking-tight">
                Brighter Tomorrow
              </span>
            </div>
          </div>

          {/* Theme Toggle Indicator (Screens 2, 5, 6 Match) */}
          <div className="px-3.5 pb-2">
            <button
              onClick={onToggleTheme}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                isDarkMode
                  ? 'bg-[#122E23] border-[#1B4335] text-[#ECFDF5] hover:border-[#22C55E]/60'
                  : 'bg-[#F8FAF7] border-[#E5E9E5] text-[#334155] hover:border-[#16A34A]/50'
              }`}
              title="Toggle Light / Dark mode"
            >
              <div className="flex items-center gap-2">
                {isDarkMode ? (
                  <Moon className="w-4 h-4 text-[#4ADE80] fill-[#4ADE80]" />
                ) : (
                  <Sun className="w-4 h-4 text-[#F59E0B]" />
                )}
                <span>{isDarkMode ? 'Dark Mode' : 'Light Mode'}</span>
              </div>
              <div className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                isDarkMode ? 'bg-[#22C55E] justify-end' : 'bg-gray-300 justify-start'
              }`}>
                <div className="w-3 h-3 rounded-full bg-white shadow-xs" />
              </div>
            </button>
          </div>

          {/* User Profile Card & Actions */}
          <div className={`p-3.5 border-t ${
            isDarkMode
              ? 'border-[#183B2E] bg-[#0A1B14]'
              : 'border-[#E5E9E5] bg-[#F8FAF7]'
          }`}>
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="w-7 h-7 rounded-full bg-[#16A34A]/20 text-[#16A34A] flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {user?.name?.[0] || 'U'}
                </div>
                <div className="truncate">
                  <span className={`text-xs font-bold block truncate ${
                    isDarkMode ? 'text-white' : 'text-gray-800'
                  }`}>
                    {user?.name || 'User'}
                  </span>
                  <span className="text-[10px] text-gray-400 block truncate">
                    Level 1 • Presenter
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-gray-200/40 dark:border-gray-800">
              {onNavigateToPublic && (
                <button
                  onClick={onNavigateToPublic}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                    isDarkMode
                      ? 'border-[#1E4336] text-[#94A3B8] hover:text-white hover:bg-[#122E23]'
                      : 'border-gray-200/70 text-gray-600 hover:text-[#16A34A] hover:bg-white'
                  }`}
                  title="View Public Homepage"
                >
                  <Globe className="w-3 h-3" />
                  <span>Public Site</span>
                </button>
              )}
              <button
                onClick={onLogout}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200/50 dark:border-rose-900/40 transition-colors cursor-pointer"
                title="End demo session"
              >
                <LogOut className="w-3 h-3" />
                <span>Log Out</span>
              </button>
            </div>
          </div>

        </div>
      </aside>
    </>
  );
}
