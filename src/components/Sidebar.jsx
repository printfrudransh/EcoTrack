import React from 'react';
import { 
  Leaf, 
  Megaphone, 
  BarChart2, 
  Trophy, 
  LogOut, 
  User, 
  Globe, 
  X,
  Sparkles
} from 'lucide-react';
import sidebarBotanicalImg from '../assets/sidebar-botanical.jpg';

export default function Sidebar({ 
  activeTab, 
  onSelectTab, 
  onLogout, 
  onNavigateToPublic, 
  user,
  mobileOpen,
  onCloseMobile
}) {
  const navItems = [
    { id: 'activities', label: 'Track Activities', icon: Leaf },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
    { id: 'impact', label: 'Impact', icon: BarChart2 },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  const handleTabClick = (id) => {
    onSelectTab?.(id);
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
        className={`fixed top-0 bottom-0 left-0 w-[240px] xl:w-[260px] bg-white border-r border-[#E5E9E5] z-50 flex flex-col justify-between transition-transform duration-300 ease-in-out font-['Plus_Jakarta_Sans',sans-serif] ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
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
                <span className="text-xl font-extrabold text-[#0F392B] font-['Outfit'] block tracking-tight">
                  EcoTrack
                </span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={onCloseMobile}
              className="p-1 rounded-lg text-gray-400 hover:text-gray-700 lg:hidden cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="mt-7 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all text-left cursor-pointer ${
                    isActive
                      ? 'bg-[#E8F8EE] text-[#15803D] font-semibold shadow-xs'
                      : 'text-[#475569] hover:bg-gray-50 hover:text-[#0F392B]'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#16A34A] fill-[#16A34A]/20' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Botanical Artwork & Tagline & User / Logout */}
        <div className="relative mt-auto">
          
          {/* Environmental Campus Artwork in bottom corner */}
          <div className="relative h-44 w-full overflow-hidden flex flex-col justify-end p-5">
            <img 
              src={sidebarBotanicalImg} 
              alt="Campus greenery illustration" 
              className="absolute inset-0 w-full h-full object-cover object-bottom opacity-20 pointer-events-none"
            />
            {/* Subtle soft white gradient overlay for readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none" />

            {/* Green Tagline matching reference image */}
            <div className="relative z-10 leading-tight">
              <span className="block text-lg xl:text-xl font-black text-[#0F392B] font-['Outfit'] tracking-tight">
                Greener
              </span>
              <span className="block text-lg xl:text-xl font-black text-[#15803D] font-['Outfit'] tracking-tight">
                People
              </span>
              <span className="block text-lg xl:text-xl font-black text-[#0F392B] font-['Outfit'] tracking-tight">
                Brighter
              </span>
              <span className="block text-lg xl:text-xl font-black text-[#16A34A] font-['Outfit'] tracking-tight">
                Tomorrow
              </span>
            </div>
          </div>

          {/* User Profile Card & Actions */}
          <div className="p-3.5 border-t border-[#E5E9E5] bg-[#F8FAF7]">
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="flex items-center gap-2 overflow-hidden">
                <div className="w-7 h-7 rounded-full bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center font-bold text-xs">
                  {user?.name?.[0] || 'A'}
                </div>
                <div className="truncate">
                  <span className="text-xs font-bold text-gray-800 block truncate">
                    {user?.name || 'Demo Admin'}
                  </span>
                  <span className="text-[10px] text-gray-500 block truncate">
                    admin@ecotrack.demo
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-gray-200/60">
              {onNavigateToPublic && (
                <button
                  onClick={onNavigateToPublic}
                  className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-medium text-gray-600 hover:text-[#16A34A] hover:bg-white border border-gray-200/70 transition-colors cursor-pointer"
                  title="View Public Homepage"
                >
                  <Globe className="w-3 h-3" />
                  <span>Public Site</span>
                </button>
              )}
              <button
                onClick={onLogout}
                className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200/70 transition-colors cursor-pointer"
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
