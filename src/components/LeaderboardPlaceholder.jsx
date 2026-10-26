import React from 'react';
import { Trophy, Medal, Award, Flame, Leaf, Users, Star } from 'lucide-react';

export default function LeaderboardPlaceholder({ isDarkMode = false }) {
  const topRankers = [
    { rank: 1, name: 'Ananya Sharma', department: 'Environmental Engineering', points: 1420, activities: 32, badge: 'Eco Champion', medalColor: 'text-amber-500 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800' },
    { rank: 2, name: 'Rahul Varma', department: 'Computer Science & Tech', points: 1280, activities: 27, badge: 'Tree Guardian', medalColor: 'text-slate-400 bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800' },
    { rank: 3, name: 'Priya Patel', department: 'Civil & Architectural Studies', points: 1150, activities: 24, badge: 'Zero Waste Advocate', medalColor: 'text-amber-700 bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-800' },
    { rank: 4, name: 'Aditya Nair', department: 'Mechanical Systems', points: 940, activities: 19, badge: 'Cycle Enthusiast', medalColor: 'text-gray-400 bg-gray-50 dark:bg-gray-800/40 border-gray-200 dark:border-gray-700' },
    { rank: 5, name: 'Simran Kaur', department: 'Biotechnology & Botany', points: 880, activities: 18, badge: 'Biodiversity Scout', medalColor: 'text-gray-400 bg-gray-50 dark:bg-gray-800/40 border-gray-200 dark:border-gray-700' },
  ];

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
            isDarkMode ? 'bg-[#3A2E12] border-[#594314] text-[#FBBF24]' : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}>
            Demonstration Standings
          </span>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {topRankers.slice(0, 3).map((r) => (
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
          {topRankers.map((st) => (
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
    </div>
  );
}
