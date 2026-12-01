import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Sun,
  Moon,
  Calendar,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  Sparkles,
  Bell,
  ShieldCheck,
  Megaphone,
  ArrowRight,
  Leaf,
  Info
} from 'lucide-react';
import { getJoinedCampaigns, cancelCampaignParticipation } from '../data/campaignsData';
import { fetchMyCampaignsApi, cancelCampaignApi } from '../services/campaigns';

export default function SettingsPage({
  user,
  isDarkMode,
  onThemeChange,
  onNavigateToTab,
  onToast
}) {
  const [activeSubTab, setActiveSubTab] = useState('campaign-history');
  const [campaignHistory, setCampaignHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');

  // Notification preference toggles
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [ecoTips, setEcoTips] = useState(true);

  const loadMyCampaigns = async () => {
    try {
      const res = await fetchMyCampaignsApi();
      if (res.success && Array.isArray(res.campaigns)) {
        setCampaignHistory(res.campaigns);
      } else {
        setCampaignHistory(getJoinedCampaigns(user));
      }
    } catch {
      setCampaignHistory(getJoinedCampaigns(user));
    }
  };

  useEffect(() => {
    loadMyCampaigns();
  }, [user]);

  const handleCancelParticipation = async (campaignId, campaignName) => {
    try {
      const res = await cancelCampaignApi(campaignId);
      if (res.success) {
        await loadMyCampaigns();
      } else {
        const updated = cancelCampaignParticipation(campaignId, user);
        setCampaignHistory(updated);
      }
    } catch {
      const updated = cancelCampaignParticipation(campaignId, user);
      setCampaignHistory(updated);
    }
    onToast?.({
      type: 'info',
      title: 'Campaign Registration Cancelled',
      message: `Your registration for "${campaignName}" has been updated.`,
    });
  };

  const filteredCampaigns = campaignHistory.filter((item) => {
    if (statusFilter === 'All') return true;
    return item.participationStatus === statusFilter;
  });

  const getParticipationBadge = (status) => {
    switch (status) {
      case 'Active':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#153A2A] text-[#4ADE80] border border-[#235841]'
              : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
          }`}>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Active</span>
          </span>
        );
      case 'Completed':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#132A3E] text-[#60A5FA] border border-[#1D4060]'
              : 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
          }`}>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Completed</span>
          </span>
        );
      case 'Cancelled':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#38161A] text-[#F87171] border border-[#592229]'
              : 'bg-red-50 text-red-600 border border-red-200'
          }`}>
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="w-full max-w-5xl font-['Plus_Jakarta_Sans',sans-serif]">

      {/* Header */}
      <div className="mb-7">
        <span className="text-[11px] font-bold text-[#16A34A] tracking-[0.25em] uppercase font-['Outfit'] block mb-1.5">
          PREFERENCES & PROFILE
        </span>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h1 className={`text-2xl sm:text-3xl font-extrabold font-['Outfit'] tracking-tight ${
              isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
            }`}>
              User Settings
            </h1>
            <p className={`text-xs sm:text-sm font-medium ${
              isDarkMode ? 'text-[#94A3B8]' : 'text-[#475569]'
            }`}>
              Manage your account and preferences
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Row */}
      <div className={`flex items-center gap-2 p-1.5 rounded-2xl border mb-8 max-w-md ${
        isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-white border-[#E5E9E5]'
      }`}>
        <button
          onClick={() => setActiveSubTab('profile')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeSubTab === 'profile'
              ? 'bg-[#16A34A] text-white shadow-xs'
              : isDarkMode
                ? 'text-[#94A3B8] hover:text-white'
                : 'text-[#475569] hover:text-gray-900'
          }`}
        >
          Profile
        </button>

        <button
          onClick={() => setActiveSubTab('campaign-history')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeSubTab === 'campaign-history'
              ? 'bg-[#16A34A] text-white shadow-xs'
              : isDarkMode
                ? 'text-[#94A3B8] hover:text-white'
                : 'text-[#475569] hover:text-gray-900'
          }`}
        >
          Campaign History
        </button>

        <button
          onClick={() => setActiveSubTab('preferences')}
          className={`flex-1 py-2 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
            activeSubTab === 'preferences'
              ? 'bg-[#16A34A] text-white shadow-xs'
              : isDarkMode
                ? 'text-[#94A3B8] hover:text-white'
                : 'text-[#475569] hover:text-gray-900'
          }`}
        >
          Preferences
        </button>
      </div>

      {/* TAB 1: Profile */}
      {activeSubTab === 'profile' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl p-6 sm:p-8 border shadow-xs mb-8 transition-colors ${
            isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
          }`}
        >
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-[#1E4336]">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#22C55E] to-[#15803D] text-white flex items-center justify-center font-bold text-2xl font-['Outfit'] shadow-md">
              {user?.name?.[0] || 'A'}
            </div>
            <div>
              <h3 className={`text-xl font-bold font-['Outfit'] ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}>
                {user?.fullName || user?.name || 'EcoTrack Member'}
              </h3>
              <span className="text-xs text-[#16A34A] font-semibold block">
                {user?.email || ''}
              </span>
              <span className="inline-block mt-1 text-[11px] px-2.5 py-0.5 rounded-full bg-[#16A34A]/10 text-[#16A34A] border border-[#16A34A]/20 font-medium">
                {user?.role || 'Member'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className={`p-4 rounded-2xl border ${
              isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-gray-50 border-gray-200'
            }`}>
              <span className="text-gray-400 text-xs block mb-1">Campus Chapter</span>
              <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                {user?.campus || 'BMSCE Green Campus Initiative'}
              </span>
            </div>

            <div className={`p-4 rounded-2xl border ${
              isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-gray-50 border-gray-200'
            }`}>
              <span className="text-gray-400 text-xs block mb-1">Account Mode</span>
              <span className="font-bold text-[#16A34A] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Frontend Demo Administrator</span>
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* TAB 2: Campaign History (Screen 8 Match) */}
      {activeSubTab === 'campaign-history' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl p-6 sm:p-8 border shadow-xs mb-8 transition-colors ${
            isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
          }`}
        >
          {/* Section Header with Status Filter */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100 dark:border-[#1E4336]">
            <div>
              <h2 className={`text-xl font-bold font-['Outfit'] ${
                isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
              }`}>
                My Campaign History
              </h2>
              <span className="text-xs text-gray-400">
                Environmental campaigns and initiatives you have registered for
              </span>
            </div>

            {/* Filter Dropdown */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl border appearance-none pr-8 outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0]'
                    : 'bg-gray-50 border-gray-200 text-gray-700'
                }`}
              >
                <option value="All">All Status</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* List or Empty State (Screen 8 Match) */}
          {filteredCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center">
              {/* Sprout Icon from Screen 8 */}
              <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-4 ${
                isDarkMode ? 'bg-[#0D231C] text-[#22C55E]' : 'bg-[#EAF8EC] text-[#16A34A]'
              }`}>
                <Leaf className="w-10 h-10" />
              </div>
              <h3 className={`text-lg font-bold font-['Outfit'] mb-1.5 ${
                isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
              }`}>
                No campaigns yet
              </h3>
              <p className="text-xs sm:text-sm text-gray-400 max-w-sm mb-6 leading-relaxed">
                Campaigns you participate in or organize will appear here. Explore active campus drives to make a direct positive difference.
              </p>
              <button
                onClick={() => onNavigateToTab?.('campaigns')}
                className="px-5 py-2.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
              >
                <Megaphone className="w-4 h-4" />
                <span>Explore Campus Campaigns</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredCampaigns.map((camp) => (
                <div
                  key={camp.campaignId}
                  className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    isDarkMode
                      ? 'bg-[#0D231C]/90 border-[#1E4336]'
                      : 'bg-gray-50/80 border-gray-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-[#16A34A] uppercase tracking-wider">
                        {camp.category}
                      </span>
                      <span>•</span>
                      <span className="text-xs text-gray-400">
                        Registered on {camp.participationDate}
                      </span>
                    </div>
                    <h4 className={`text-base font-bold ${
                      isDarkMode ? 'text-white' : 'text-gray-900'
                    }`}>
                      {camp.campaignName}
                    </h4>
                    <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Event: {camp.eventDate}</span>
                      </div>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{camp.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    {getParticipationBadge(camp.participationStatus)}
                    {camp.participationStatus === 'Active' && camp.campaignStatus !== 'Completed' && (
                      <button
                        onClick={() => handleCancelParticipation(camp.campaignId, camp.campaignName)}
                        className="text-xs text-gray-400 hover:text-red-500 font-medium transition-colors cursor-pointer"
                        title="Cancel participation"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* TAB 3: Preferences */}
      {activeSubTab === 'preferences' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl p-6 sm:p-8 border shadow-xs mb-8 transition-colors ${
            isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
          }`}
        >
          <h2 className={`text-xl font-bold font-['Outfit'] mb-4 ${
            isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
          }`}>
            Notifications & Eco Reminders
          </h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-gray-100 dark:border-[#1E4336]">
              <div>
                <span className={`text-sm font-semibold block ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                  Campaign Reminders
                </span>
                <span className="text-xs text-gray-400">Receive alerts before scheduled tree plantation or cleanup drives.</span>
              </div>
              <input
                type="checkbox"
                checked={emailAlerts}
                onChange={(e) => setEmailAlerts(e.target.checked)}
                className="w-4 h-4 accent-[#16A34A] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-gray-100 dark:border-[#1E4336]">
              <div>
                <span className={`text-sm font-semibold block ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                  Weekly Environmental Digest
                </span>
                <span className="text-xs text-gray-400">Summary of total carbon offsets and campus community achievements.</span>
              </div>
              <input
                type="checkbox"
                checked={weeklyDigest}
                onChange={(e) => setWeeklyDigest(e.target.checked)}
                className="w-4 h-4 accent-[#16A34A] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-gray-100 dark:border-[#1E4336]">
              <div>
                <span className={`text-sm font-semibold block ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                  Daily Zero-Waste Tips
                </span>
                <span className="text-xs text-gray-400">Practical mini-habits for single-use plastic reduction and energy conservation.</span>
              </div>
              <input
                type="checkbox"
                checked={ecoTips}
                onChange={(e) => setEcoTips(e.target.checked)}
                className="w-4 h-4 accent-[#16A34A] cursor-pointer"
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* SECTION: Appearance & Theme Selector (Screen 8 Match) */}
      <div className={`rounded-3xl p-6 sm:p-8 border shadow-xs transition-colors ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className={`text-xl font-bold font-['Outfit'] mb-1 ${
              isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
            }`}>
              Appearance
            </h2>
            <p className={`text-xs sm:text-sm font-medium ${
              isDarkMode ? 'text-[#94A3B8]' : 'text-[#475569]'
            }`}>
              Theme: Choose your preferred theme
            </p>
          </div>

          {/* Theme Selector Pills matching Screen 8 */}
          <div className={`flex items-center gap-1.5 p-1.5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-gray-100 border-gray-200'
          }`}>
            {/* Light Pill */}
            <button
              onClick={() => onThemeChange?.('light')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                !isDarkMode
                  ? 'bg-white text-[#0F392B] shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Sun className={`w-4 h-4 ${!isDarkMode ? 'text-[#F59E0B]' : 'text-gray-400'}`} />
              <span>Light</span>
            </button>

            {/* Dark Pill */}
            <button
              onClick={() => onThemeChange?.('dark')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isDarkMode
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <Moon className="w-4 h-4 text-white fill-white" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
