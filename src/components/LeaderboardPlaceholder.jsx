import React, { useState, useEffect, useCallback } from 'react';
import {
  Trophy,
  Medal,
  Award,
  Leaf,
  Users,
  Star,
  RotateCcw,
  Calendar,
  Building2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { fetchLeaderboardUsers } from '../services/auth';
import CommunityImpactSection from './community/CommunityImpactSection';

/**
 * Campus Green Leaderboard Component
 * Displays real student rankings calculated strictly from verified MySQL points_transactions ledger.
 * Supports two sections: Student Leaderboard & Community Impact (explore & compare students).
 */
export default function LeaderboardPlaceholder({ user, isDarkMode = false, onNavigateToLogActivity }) {
  const [activeSection, setActiveSection] = useState('leaderboard'); // 'leaderboard' | 'community'
  const [rankedUsers, setRankedUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState('all'); // 'all' | 'monthly' | 'yearly'
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [currentUserStanding, setCurrentUserStanding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadLeaderboard = useCallback(async (period = selectedPeriod, department = selectedDepartment, isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setIsRefreshing(true);

    try {
      const data = await fetchLeaderboardUsers({
        period,
        department: department !== 'All' ? department : undefined,
      });

      // Use rankings array computed by backend directly from MySQL points ledger
      const rankings = data.rankings || [];
      const depts = data.departments || [];
      const current = data.currentUser || null;

      setRankedUsers(rankings);
      if (depts.length > 0) {
        setDepartments(depts);
      }
      setCurrentUserStanding(current);
    } catch (err) {
      console.error('[Leaderboard Component] Failed to load leaderboard rankings:', err);
      setRankedUsers([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [selectedPeriod, selectedDepartment]);

  // Initial load and filter change
  useEffect(() => {
    loadLeaderboard(selectedPeriod, selectedDepartment);
  }, [loadLeaderboard, selectedPeriod, selectedDepartment]);

  // Real-time synchronization on approval, rejection, visibility, focus, and polling
  useEffect(() => {
    const handleFocus = () => loadLeaderboard(selectedPeriod, selectedDepartment, true);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadLeaderboard(selectedPeriod, selectedDepartment, true);
      }
    };
    const handleDataUpdated = () => {
      loadLeaderboard(selectedPeriod, selectedDepartment, true);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('ecotrack:data-updated', handleDataUpdated);
    window.addEventListener('ecotrack:activity-status-changed', handleDataUpdated);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadLeaderboard(selectedPeriod, selectedDepartment, true);
      }
    }, 15000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('ecotrack:data-updated', handleDataUpdated);
      window.removeEventListener('ecotrack:activity-status-changed', handleDataUpdated);
      clearInterval(intervalId);
    };
  }, [loadLeaderboard, selectedPeriod, selectedDepartment]);

  const handlePeriodChange = (period) => {
    setSelectedPeriod(period);
  };

  const handleDepartmentChange = (e) => {
    setSelectedDepartment(e.target.value);
  };

  const handleManualRefresh = () => {
    loadLeaderboard(selectedPeriod, selectedDepartment, false);
  };

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. Top Banner */}
      <div
        className={`rounded-3xl border p-6 sm:p-8 mb-6 shadow-xs transition-colors ${
          isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold mb-2 uppercase tracking-wider ${
                isDarkMode
                  ? 'bg-[#153A2A] text-[#4ADE80] border border-[#235841]'
                  : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Campus Sustainability Standings</span>
            </div>
            <h1
              className={`text-2xl sm:text-3xl font-extrabold font-['Outfit'] ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}
            >
              {activeSection === 'community' ? 'Community Impact & Comparison' : 'Campus Green Leaderboard'}
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              {activeSection === 'community'
                ? 'Explore verified student sustainability contributions, track category breakdowns, and compare impact.'
                : 'Honoring student changemakers and academic departments driving verified eco-contributions.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {activeSection === 'leaderboard' && (
              <button
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                className={`p-2.5 rounded-2xl border transition-colors cursor-pointer flex items-center justify-center ${
                  isDarkMode
                    ? 'bg-[#153A2A] border-[#235841] text-gray-300 hover:text-white hover:bg-[#1E4D38]'
                    : 'bg-white border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
                title="Refresh standings"
                aria-label="Refresh leaderboard"
              >
                <RotateCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#16A34A]' : ''}`} />
              </button>
            )}

            <span
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                isDarkMode
                  ? 'bg-[#153A2A] border-[#235841] text-[#4ADE80]'
                  : 'bg-[#EAF8EC] border-[#C6EED0] text-[#16A34A]'
              }`}
            >
              Campus Verified Standings
            </span>
          </div>
        </div>

        {/* Section Tabs: 1. Student Leaderboard | 2. Community Impact */}
        <div
          className={`mt-5 pt-5 border-t flex flex-wrap items-center gap-2 ${
            isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'
          }`}
        >
          <div className="inline-flex items-center gap-1.5 bg-gray-100/80 dark:bg-[#0D231C] p-1 rounded-2xl border border-gray-200/60 dark:border-[#1E4336]">
            <button
              type="button"
              onClick={() => setActiveSection('leaderboard')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSection === 'leaderboard'
                  ? isDarkMode
                    ? 'bg-[#16A34A] text-white shadow-xs'
                    : 'bg-white text-[#0F392B] shadow-xs'
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Student Leaderboard</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('community')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSection === 'community'
                  ? isDarkMode
                    ? 'bg-[#16A34A] text-white shadow-xs'
                    : 'bg-white text-[#0F392B] shadow-xs'
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Community Impact</span>
            </button>
          </div>
        </div>
      </div>

      {activeSection === 'community' ? (
        <CommunityImpactSection
          user={user}
          isDarkMode={isDarkMode}
          onBackToLeaderboard={() => setActiveSection('leaderboard')}
        />
      ) : (
        <>

      {/* 2. Filter Controls Bar */}
      <div
        className={`rounded-3xl border p-4 sm:p-5 mb-8 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 transition-colors ${
          isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
        }`}
      >
        {/* Time Period Filter Pills */}
        <div className="flex items-center gap-1.5 bg-gray-100/80 dark:bg-[#0D231C] p-1 rounded-2xl border border-gray-200/60 dark:border-[#1E4336] self-start sm:self-auto overflow-x-auto max-w-full">
          <button
            onClick={() => handlePeriodChange('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              selectedPeriod === 'all'
                ? isDarkMode
                  ? 'bg-[#16A34A] text-white shadow-xs'
                  : 'bg-white text-[#0F392B] shadow-xs'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
            }`}
          >
            All Time
          </button>
          <button
            onClick={() => handlePeriodChange('monthly')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              selectedPeriod === 'monthly'
                ? isDarkMode
                  ? 'bg-[#16A34A] text-white shadow-xs'
                  : 'bg-white text-[#0F392B] shadow-xs'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
            }`}
          >
            This Month
          </button>
          <button
            onClick={() => handlePeriodChange('yearly')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              selectedPeriod === 'yearly'
                ? isDarkMode
                  ? 'bg-[#16A34A] text-white shadow-xs'
                  : 'bg-white text-[#0F392B] shadow-xs'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
            }`}
          >
            This Year
          </button>
        </div>

        {/* Department Filter & Logged-in User Position Indicator */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-gray-400" />
            <select
              value={selectedDepartment}
              onChange={handleDepartmentChange}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors outline-hidden ${
                isDarkMode
                  ? 'bg-[#0D231C] border-[#1E4336] text-gray-200 hover:border-emerald-500/50'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'
              }`}
            >
              <option value="All">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {currentUserStanding && (
            <div
              className={`px-3 py-1.5 rounded-xl text-xs border flex items-center gap-1.5 font-medium ${
                currentUserStanding.isRanked
                  ? (isDarkMode ? 'bg-[#153A2A] border-[#235841] text-[#4ADE80]' : 'bg-[#EAF8EC] border-[#C6EED0] text-[#16A34A]')
                  : (isDarkMode ? 'bg-[#0D231C] border-[#1E4336] text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-500')
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {currentUserStanding.isRanked
                  ? `Your Rank: #${currentUserStanding.rank} (${currentUserStanding.points} pts)`
                  : 'Unranked (0 pts earned)'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 3. Empty State (When no students have earned points in this filter view) */}
      {!loading && rankedUsers.length === 0 ? (
        <div
          className={`rounded-3xl border p-12 text-center shadow-xs transition-colors ${
            isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
          }`}
        >
          <div
            className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center mb-4 ${
              isDarkMode ? 'bg-[#0D231C] text-[#22C55E]' : 'bg-[#EAF8EC] text-[#16A34A]'
            }`}
          >
            <Trophy className="w-8 h-8" />
          </div>
          <h3
            className={`text-xl font-bold font-['Outfit'] mb-2 ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}
          >
            No student rankings available yet.
          </h3>
          <p className="text-sm text-gray-400 max-w-md mx-auto mb-6">
            Earn Eco Points by logging approved sustainability activities to rank on the campus leaderboard!
          </p>
          {onNavigateToLogActivity && (
            <button
              onClick={onNavigateToLogActivity}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
            >
              <Leaf className="w-4 h-4" />
              <span>Log an Activity</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* 4. Top 3 Podium Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
            {rankedUsers.slice(0, 3).map((r) => {
              const isFirst = r.rank === 1;
              const isSecond = r.rank === 2;
              const isThird = r.rank === 3;

              return (
                <div
                  key={r.user_id || r.rank}
                  className={`p-6 rounded-3xl border shadow-xs relative overflow-hidden flex flex-col justify-between transition-all ${
                    isDarkMode
                      ? isFirst
                        ? 'bg-[#122E23] border-amber-500/60 ring-2 ring-amber-500/20'
                        : isSecond
                          ? 'bg-[#122E23] border-slate-500/50'
                          : 'bg-[#122E23] border-amber-800/50'
                      : isFirst
                        ? 'bg-white border-amber-400 ring-2 ring-amber-400/20 shadow-md'
                        : isSecond
                          ? 'bg-white border-slate-300'
                          : 'bg-white border-orange-300'
                  }`}
                >
                  {/* Subtle Corner Glow for #1 */}
                  {isFirst && (
                    <div className="absolute top-0 right-0 w-28 h-28 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-9 h-9 rounded-2xl border flex items-center justify-center font-black text-sm ${r.medalColor}`}
                        >
                          {isFirst ? (
                            <Trophy className="w-4 h-4 text-amber-500" />
                          ) : (
                            <Medal className="w-4 h-4" />
                          )}
                        </span>
                        <span className="text-xs font-bold text-gray-400">
                          #{r.rank}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {r.isCurrentUser && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
                            You
                          </span>
                        )}
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            isDarkMode
                              ? isFirst
                                ? 'bg-amber-950/40 text-amber-400 border-amber-800/60'
                                : isSecond
                                  ? 'bg-slate-900/40 text-slate-300 border-slate-700/60'
                                  : 'bg-orange-950/40 text-orange-400 border-orange-800/60'
                              : isFirst
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : isSecond
                                  ? 'bg-slate-50 text-slate-700 border-slate-200'
                                  : 'bg-orange-50 text-orange-700 border-orange-200'
                          }`}
                        >
                          {r.badge}
                        </span>
                      </div>
                    </div>

                    <h3
                      className={`text-lg font-bold font-['Outfit'] mb-1 truncate ${
                        isDarkMode ? 'text-white' : 'text-[#0F392B]'
                      }`}
                      title={r.name}
                    >
                      {r.name}
                    </h3>
                    <span className="text-xs text-gray-400 block mb-4 truncate" title={r.department}>
                      {r.department}
                    </span>
                  </div>

                  <div
                    className={`pt-3 border-t flex items-center justify-between ${
                      isDarkMode ? 'border-[#1E4336]' : 'border-gray-100'
                    }`}
                  >
                    <span className="text-xs text-gray-400 font-medium">
                      {r.activities} approved action{r.activities !== 1 ? 's' : ''}
                    </span>
                    <div className="flex items-center gap-1.5 font-extrabold text-[#16A34A] dark:text-[#4ADE80] text-base">
                      <span>{Number(r.points).toLocaleString('en-IN')}</span>
                      <Leaf className="w-3.5 h-3.5 fill-current" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5. Full Standings Table */}
          <div
            className={`rounded-3xl border p-6 shadow-xs transition-colors ${
              isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
            }`}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3
                  className={`text-base sm:text-lg font-bold font-['Outfit'] ${
                    isDarkMode ? 'text-white' : 'text-[#0F392B]'
                  }`}
                >
                  All Student Standings
                </h3>
                <span className="text-xs text-gray-400">
                  {rankedUsers.length} student{rankedUsers.length !== 1 ? 's' : ''} with verified Eco Points
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                      isDarkMode ? 'border-[#1B4335] text-gray-400' : 'border-gray-200 text-gray-500'
                    }`}
                  >
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-center">Approved Activities</th>
                    <th className="py-3 px-4 text-right">Eco Points</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y text-xs sm:text-sm ${
                    isDarkMode ? 'divide-[#1B4335]' : 'divide-gray-100'
                  }`}
                >
                  {rankedUsers.map((st) => (
                    <tr
                      key={st.user_id || st.rank}
                      className={`transition-colors ${
                        st.isCurrentUser
                          ? (isDarkMode ? 'bg-[#153A2A]/80 font-semibold' : 'bg-emerald-50/80 font-semibold')
                          : (isDarkMode ? 'hover:bg-[#153A2A]/40' : 'hover:bg-gray-50/60')
                      }`}
                    >
                      <td className="py-3.5 px-4 font-bold">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-xl text-xs font-black ${
                            st.rank === 1
                              ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-600 dark:text-amber-400 border border-amber-300 dark:border-amber-700'
                              : st.rank === 2
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-300 dark:border-slate-700'
                                : st.rank === 3
                                  ? 'bg-orange-100 dark:bg-orange-950/80 text-orange-700 dark:text-orange-400 border border-orange-300 dark:border-orange-800'
                                  : 'text-gray-400 font-bold'
                          }`}
                        >
                          #{st.rank}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-bold ${
                              isDarkMode ? 'text-white' : 'text-gray-900'
                            }`}
                          >
                            {st.name || st.full_name}
                          </span>
                          {st.isCurrentUser && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30">
                              You
                            </span>
                          )}
                        </div>
                        {st.badge && st.rank <= 3 && (
                          <span className="text-[10px] text-gray-400 block sm:hidden">
                            {st.badge}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-gray-400 text-xs">
                        {st.department}
                      </td>

                      <td className="py-3.5 px-4 text-center font-medium text-gray-500 dark:text-gray-300">
                        {st.activities || st.approved_activities || 0}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5 font-black text-[#16A34A] dark:text-[#4ADE80]">
                          <span>{Number(st.points).toLocaleString('en-IN')}</span>
                          <Leaf className="w-3.5 h-3.5 fill-current" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
        </>
      )}
    </div>
  );
}
