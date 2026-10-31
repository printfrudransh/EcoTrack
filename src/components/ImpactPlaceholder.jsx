import React, { useMemo } from 'react';
import { BarChart2, Trees, Recycle, Zap, Leaf } from 'lucide-react';
import { getStoredActivities, calculateActivitiesCO2 } from '../data/activitiesData';

export default function ImpactPlaceholder({ user, isDarkMode = false }) {
  const activities = useMemo(() => getStoredActivities(user), [user]);
  const approved = useMemo(() => activities.filter((a) => a.status === 'Approved'), [activities]);

  // Dynamic metrics calculated strictly from legitimate approved records (starts at 0)
  const saplingsPlanted = useMemo(() => {
    return approved
      .filter((a) => a.categoryId === 'tree-planting')
      .reduce((sum, a) => sum + (parseFloat(a.quantity) || 1), 0);
  }, [approved]);

  const wasteSegregatedKg = useMemo(() => {
    return approved
      .filter((a) => a.categoryId === 'waste-recycling')
      .reduce((sum, a) => sum + (parseFloat(a.quantity) || 1), 0);
  }, [approved]);

  const energyActions = useMemo(() => {
    return approved
      .filter((a) => a.categoryId === 'energy-water')
      .reduce((sum, a) => sum + (parseFloat(a.quantity) || 1), 0);
  }, [approved]);

  const co2SavedKg = useMemo(() => {
    return calculateActivitiesCO2(activities);
  }, [activities]);

  const metrics = [
    {
      title: 'Saplings Planted',
      value: `${saplingsPlanted}`,
      unit: saplingsPlanted === 1 ? 'native tree' : 'native trees',
      icon: Trees,
      color: 'text-[#16A34A]',
      bg: 'bg-[#EAF8EC]',
      border: 'border-[#C6EED0]',
    },
    {
      title: 'Waste Segregated',
      value: `${wasteSegregatedKg}`,
      unit: 'kg recycled',
      icon: Recycle,
      color: 'text-[#0284C7]',
      bg: 'bg-[#E9F4FE]',
      border: 'border-[#C3E1FA]',
    },
    {
      title: 'Energy Conservation',
      value: `${energyActions}`,
      unit: 'actions logged',
      icon: Zap,
      color: 'text-[#D97706]',
      bg: 'bg-[#FEF7DC]',
      border: 'border-[#FDE68A]',
    },
    {
      title: 'CO₂ Avoided',
      value: `${co2SavedKg}`,
      unit: 'kg CO₂ equivalent',
      icon: Leaf,
      color: 'text-[#7E22CE]',
      bg: 'bg-[#F2EDFC]',
      border: 'border-[#DDD2F9]',
    },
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
            isDarkMode ? 'bg-[#153A2A] border-[#235841] text-[#4ADE80]' : 'bg-[#EAF8EC] border-[#C6EED0] text-[#16A34A]'
          }`}>
            Campus Verified Metrics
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

      {/* Impact Status Card */}
      <div className={`rounded-3xl border p-6 sm:p-7 shadow-xs mb-6 transition-colors ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className={`text-lg font-bold font-['Outfit'] ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}>
              Your Sustainability Action History
            </h3>
            <span className="text-xs text-gray-400">
              Verified submissions and environmental impact generated by your activities
            </span>
          </div>
        </div>

        {approved.length === 0 ? (
          <div className="py-8 text-center">
            <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-3 ${
              isDarkMode ? 'bg-[#0D231C] text-[#22C55E]' : 'bg-[#EAF8EC] text-[#16A34A]'
            }`}>
              <Leaf className="w-6 h-6" />
            </div>
            <h4 className={`text-sm font-bold font-['Outfit'] mb-1 ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}>
              No environmental impact records yet
            </h4>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Your carbon offset and diversion metrics will be automatically calculated as you log verified campus activities.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-[#1A3D2F]">
            {approved.slice(0, 5).map((act) => (
              <div key={act.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <span className={`font-semibold block ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
                    {act.activityName}
                  </span>
                  <span className="text-[10px] text-gray-400">{act.date} &bull; {act.quantity}</span>
                </div>
                <span className="font-bold text-[#16A34A]">{act.points} pts</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
