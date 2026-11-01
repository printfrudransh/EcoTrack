import React, { useState, useEffect } from 'react';
import { Trophy, Medal, Award, Flame, Leaf, Users, Star, ArrowRight } from 'lucide-react';
import { fetchLeaderboardUsers } from '../services/auth';
import { getStoredActivities } from '../data/activitiesData';

export default function LeaderboardPlaceholder({ user, isDarkMode = false, onNavigateToLogActivity }) {
  const [rankedUsers, setRankedUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadLeaderboard() {
      setLoading(true);
      try {
        const users = await fetchLeaderboardUsers();
        // Compute verified points from actual database/storage activities
        const computed = (users || []).map((u) => {
          const activities = getStoredActivities(u.user_id || u.id);
          const approved = activities.filter((a) => a.status === 'Approved');
          const points = approved.reduce((acc, curr) => {
            const pts = parseInt((curr.points || '').replace('+', '').replace('—', '0'), 10);
            return acc + (isNaN(pts) ? 0 : pts);
          }, 0);

          return {
            id: u.user_id || u.id,
            name: u.full_name || u.fullName || u.name,
            department: u.department || u.college || 'Campus Member',
            points,
            activities: approved.length,
          };
        });

        // Filter for users who have earned points from legitimate approved activities
        const eligible = computed
          .filter((u) => u.points > 0)
          .sort((a, b) => b.points - a.points)
          .map((u, index) => ({
            ...u,
            rank: index + 1,
            badge: index === 0 ? 'Eco Champion' : index === 1 ? 'Green Ambassador' : index === 2 ? 'Action Leader' : 'Active Contributor',
            medalColor:
              index === 0
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
                : index === 1
                  ? 'text-slate-400 bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
                  : index === 2
                    ? 'text-amber-700 bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800'
                    : 'text-gray-400 bg-gray-50 dark:bg-gray-800/40 border-gray-200 dark:border-gray-700',
          }));

        if (isMounted) {
          setRankedUsers(eligible);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setRankedUsers([]);
          setLoading(false);
        }
      }
    }

    loadLeaderboard();
    return () => {
      isMounted = false;
    };
  }, [user]);

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Banner */}
      <div className={`rounded-3xl border p-6 sm:p-8 mb-8 shadow-xs transition-colors ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold mb-2 uppercase tracking-wider ${
              isDarkMode ? 'bg-[#153A2A] text-[#4ADE80] border border-[#235841]' : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
            }`}>
              <Trophy className="w-3.5 h-3.5" />
              <span>Campus Sustainability Standings</span>
            </div>
            <h1 className={`text-2xl sm:text-3xl font-extrabold font-['Outfit'] ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}>
              Campus Green Leaderboard
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              Honoring student changemakers and academic departments driving verified eco-contributions.
            </p>
          </div>

          <span className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
            isDarkMode ? 'bg-[#153A2A] border-[#235841] text-[#4ADE80]' : 'bg-[#EAF8EC] border-[#C6EED0] text-[#16A34A]'
          }`}>
            Campus Verified Standings
          </span>
        </div>
      </div>

      {/* When no eligible records exist, show suitable clean empty state */}
      {!loading && rankedUsers.length === 0 ? (
        <div className={`rounded-3xl border p-12 text-center shadow-xs transition-colors ${
          isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
        }`}>
          <div className={`w-16 h-16 rounded-3xl mx-auto flex items-center justify-center mb-4 ${
            isDarkMode ? 'bg-[#0D231C] text-[#22C55E]' : 'bg-[#EAF8EC] text-[#16A34A]'
          }`}>
            <Trophy className="w-8 h-8" />
          </div>
          <h3 className={`text-xl font-bold font-['Outfit'] mb-2 ${
            isDarkMode ? 'text-white' : 'text-[#0F392B]'
          }`}>
            No student rankings available yet.
          </h3>
          <p className="text-sm text-gray-400 max-w-md mx-auto mb-6">
            Earn Eco Points by logging approved sustainability activities to rank on the campus leaderboard!
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
            {rankedUsers.slice(0, 3).map((r) => (
              <div
                key={r.rank}
                className={`p-6 rounded-3xl border shadow-xs relative overflow-hidden flex flex-col justify-between transition-colors ${
                  isDarkMode
                    ? 'bg-[#122E23] border-[#1B4335]'
                    : r.rank === 1 ? 'bg-white border-[#16A34A] ring-2 ring-[#16A34A]/20' : 'bg-white border-[#E5E9E5]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`w-9 h-9 rounded-2xl border flex items-center justify-center font-black text-sm ${r.medalColor}`}>
                      #{r.rank}
                    </span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                      isDarkMode
                        ? 'bg-[#153A2A] text-[#4ADE80] border-[#235841]'
                        : 'bg-[#EAF8EC] text-[#16A34A] border-[#C6EED0]'
                    }`}>
                      {r.badge}
                    </span>
                  </div>

                  <h3 className={`text-lg font-bold font-['Outfit'] mb-1 ${
                    isDarkMode ? 'text-white' : 'text-[#0F392B]'
                  }`}>
                    {r.name}
                  </h3>
                  <span className="text-xs text-gray-400 block mb-4">
                    {r.department}
                  </span>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-[#1E4336] flex items-center justify-between">
                  <span className="text-xs text-gray-400">{r.activities} activities</span>
                  <div className="flex items-center gap-1 font-extrabold text-[#16A34A] text-base">
                    <span>{r.points}</span>
                    <Leaf className="w-3.5 h-3.5 fill-[#16A34A]" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Full Leaderboard Table */}
          <div className={`rounded-3xl border p-6 shadow-xs transition-colors ${
            isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
          }`}>
            <h3 className={`text-base font-bold font-['Outfit'] mb-4 ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}>
              All Student Standings
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-[#1A3D2F]">
              {rankedUsers.map((st) => (
                <div key={st.rank} className="py-3.5 flex items-center justify-between gap-4 text-xs sm:text-sm">
                  <div className="flex items-center gap-3.5">
                    <span className="w-7 text-center font-bold text-gray-400">
                      #{st.rank}
                    </span>
                    <div>
                      <span className={`font-bold block ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                        {st.name}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {st.department}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <span className="text-gray-400 text-xs hidden sm:inline">
                      {st.activities} actions
                    </span>
                    <div className="flex items-center gap-1 font-bold text-[#16A34A]">
                      <span>{st.points} pts</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
