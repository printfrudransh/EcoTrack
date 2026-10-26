import React from 'react';
import { Trophy, Medal, Award, Flame, Leaf, Users, Star } from 'lucide-react';

export default function LeaderboardPlaceholder() {
  const topRankers = [
    { rank: 1, name: 'Ananya Sharma', department: 'Environmental Engineering', points: 1420, activities: 32, badge: 'Eco Champion', medalColor: 'text-amber-500 bg-amber-50 border-amber-200' },
    { rank: 2, name: 'Rahul Varma', department: 'Computer Science & Tech', points: 1280, activities: 27, badge: 'Tree Guardian', medalColor: 'text-slate-400 bg-slate-50 border-slate-200' },
    { rank: 3, name: 'Priya Patel', department: 'Civil & Architectural Studies', points: 1150, activities: 24, badge: 'Zero Waste Advocate', medalColor: 'text-amber-700 bg-orange-50 border-orange-200' },
    { rank: 4, name: 'Aditya Nair', department: 'Mechanical Systems', points: 940, activities: 19, badge: 'Cycle Enthusiast', medalColor: 'text-gray-400 bg-gray-50 border-gray-200' },
    { rank: 5, name: 'Simran Kaur', department: 'Biotechnology & Botany', points: 880, activities: 18, badge: 'Biodiversity Scout', medalColor: 'text-gray-400 bg-gray-50 border-gray-200' },
  ];

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl border border-[#E5E9E5] p-6 sm:p-8 mb-8 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0] mb-2 uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              <span>Campus Sustainability Standings</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F392B] font-['Outfit']">
              Campus Green Leaderboard
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Honoring student changemakers and academic departments driving verified eco-contributions.
            </p>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
            Demonstration Standings
          </span>
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        {topRankers.slice(0, 3).map((r) => (
          <div
            key={r.rank}
            className={`p-6 rounded-3xl border bg-white shadow-xs relative overflow-hidden flex flex-col justify-between ${
              r.rank === 1 ? 'border-[#16A34A] ring-2 ring-[#16A34A]/20' : 'border-[#E5E9E5]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className={`w-9 h-9 rounded-2xl border flex items-center justify-center font-black text-sm ${r.medalColor}`}>
                  #{r.rank}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]">
                  {r.badge}
                </span>
              </div>

              <h3 className="text-lg font-bold text-[#0F392B] font-['Outfit'] mb-1">
                {r.name}
              </h3>
              <span className="text-xs text-gray-500 block mb-4">
                {r.department}
              </span>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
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
      <div className="bg-white rounded-3xl border border-[#E5E9E5] p-6 shadow-xs">
        <h3 className="text-base font-bold text-[#0F392B] font-['Outfit'] mb-4">
          All Student Standings
        </h3>
        <div className="divide-y divide-gray-100">
          {topRankers.map((st) => (
            <div key={st.rank} className="py-3.5 flex items-center justify-between gap-4 text-xs sm:text-sm">
              <div className="flex items-center gap-3.5">
                <span className="w-7 text-center font-bold text-gray-400">
                  #{st.rank}
                </span>
                <div>
                  <span className="font-bold text-gray-800 block">
                    {st.name}
                  </span>
                  <span className="text-[11px] text-gray-400">
                    {st.department}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <span className="text-gray-500 text-xs hidden sm:inline">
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
