import React from 'react';
import { BarChart2, TrendingUp, Trees, Recycle, Zap, Users, Info } from 'lucide-react';

export default function ImpactPlaceholder({ isDarkMode = false }) {
  const metrics = [
    { title: 'Saplings Planted', value: '450+', unit: 'native trees', icon: Trees, color: 'text-[#16A34A]', bg: 'bg-[#EAF8EC]', border: 'border-[#C6EED0]' },
    { title: 'Waste Segregated', value: '1,820', unit: 'kg recycled', icon: Recycle, color: 'text-[#0284C7]', bg: 'bg-[#E9F4FE]', border: 'border-[#C3E1FA]' },
    { title: 'Energy Conserved', value: '3,400', unit: 'kWh saved', icon: Zap, color: 'text-[#D97706]', bg: 'bg-[#FEF7DC]', border: 'border-[#FDE68A]' },
    { title: 'Active Students', value: '620+', unit: 'participants', icon: Users, color: 'text-[#7E22CE]', bg: 'bg-[#F2EDFC]', border: 'border-[#DDD2F9]' },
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
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Campus Environmental Accounting</span>
            </div>
            <h1 className={`text-2xl sm:text-3xl font-extrabold font-['Outfit'] ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}>
              Environmental Progress & Impact Matrix
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              Consolidated carbon offset calculations, trees protected, and resource diversion metrics.
            </p>
          </div>

          <span className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
            isDarkMode ? 'bg-[#3A2E12] border-[#594314] text-[#FBBF24]' : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}>
            Demonstration Metrics
          </span>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <div
              key={idx}
              className={`p-5 rounded-3xl border shadow-xs flex items-center gap-4 transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : `bg-white ${m.border}`
              }`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 border ${
                isDarkMode ? 'bg-[#0D231C] border-[#1E4336] text-[#4ADE80]' : `${m.bg} ${m.color} ${m.border}`
              }`}>
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-gray-400 font-medium block">
                  {m.title}
                </span>
                <span className={`text-2xl font-extrabold font-['Outfit'] block leading-tight ${
                  isDarkMode ? 'text-white' : 'text-[#0F392B]'
                }`}>
                  {m.value}
                </span>
                <span className="text-[11px] text-gray-400">
                  {m.unit}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Impact Chart Card */}
      <div className={`rounded-3xl border p-6 sm:p-7 shadow-xs mb-6 transition-colors ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className={`text-lg font-bold font-['Outfit'] ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}>
              Monthly Community Action Trends
            </h3>
            <span className="text-xs text-gray-400">
              Verified submissions across student halls and campus departments
            </span>
          </div>
          <span className={`text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1 ${
            isDarkMode ? 'bg-[#153A2A] text-[#4ADE80] border border-[#235841]' : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
          }`}>
            <TrendingUp className="w-3.5 h-3.5" /> +28% this semester
          </span>
        </div>

        {/* Bar Visualizer */}
        <div className={`h-44 w-full flex items-end justify-between gap-3 sm:gap-6 pt-6 px-2 sm:px-6 pb-2 rounded-2xl border ${
          isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-100'
        }`}>
          {[
            { month: 'Nov', val: 38 },
            { month: 'Dec', val: 45 },
            { month: 'Jan', val: 62 },
            { month: 'Feb', val: 54 },
            { month: 'Mar', val: 78 },
            { month: 'Apr', val: 92 },
            { month: 'May', val: 68 },
          ].map((bar, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
              <span className="text-[10px] text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                {bar.val * 5}
              </span>
              <div
                className="w-full max-w-[40px] rounded-t-xl bg-gradient-to-t from-[#15803D] via-[#16A34A] to-[#4ADE80] transition-all group-hover:brightness-110 shadow-xs"
                style={{ height: `${bar.val}%` }}
              />
              <span className="text-xs font-medium text-gray-400">{bar.month}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Notice Note */}
      <div className={`p-4 rounded-2xl border text-xs flex items-center gap-3 ${
        isDarkMode ? 'bg-[#0D231C] border-[#1E4336] text-gray-400' : 'bg-gray-50 border-gray-200/80 text-gray-500'
      }`}>
        <Info className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
        <span>Illustrative academic metrics designed for classroom presentation. No real environmental carbon credits are claimed.</span>
      </div>
    </div>
  );
}
