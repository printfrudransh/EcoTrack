import React, { useState, useEffect } from 'react';
import {
  Bike,
  Route,
  Users,
  Compass,
  Footprints,
  Car,
  CheckSquare,
  TrendingUp,
  Info,
  Calendar,
} from 'lucide-react';
import BarChart from '../charts/BarChart';
import DoughnutChart from '../charts/DoughnutChart';
import AnalyticsFilters from '../AnalyticsFilters';
import { fetchTransportAnalyticsApi } from '../../../services/admin';

export default function SustainableTransportAnalytics({ isDarkMode = false }) {
  const [filters, setFilters] = useState({
    period: 'Monthly',
    startDate: '',
    endDate: '',
    department: 'All',
    campaignId: 'All',
  });

  const [chartMode, setChartMode] = useState('Weekly'); // 'Weekly' | 'Monthly'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchTransportAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load sustainable transport analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const handleDataUpdate = () => loadData();
    window.addEventListener('ecotrack:data-updated', handleDataUpdate);
    return () => window.removeEventListener('ecotrack:data-updated', handleDataUpdate);
  }, [filters]);

  const kpis = data?.kpis || {
    totalApprovedActivities: 0,
    totalDistanceKm: 0,
    avgDistancePerStudent: 0,
    participatingStudentsCount: 0,
    participationPct: 0,
    totalEligibleStudents: 0,
    nonParticipatingCount: 0,
    nonParticipationPct: 0,
    activitiesComparison: null,
    period: filters.period || 'Monthly',
  };

  const walkingStats = data?.walkingStats || {
    petrolCarReplacement: {
      distanceKm: 0,
      approvedActivities: 0,
      participatingStudents: 0,
      avgDistanceKm: 0,
    },
    overall: {
      distanceKm: 0,
      approvedActivities: 0,
      participatingStudents: 0,
      avgDistanceKm: 0,
    },
  };

  const walkingChartData = chartMode === 'Weekly'
    ? (data?.walkingWeeklyChart || [])
    : (data?.walkingMonthlyChart || []);

  const participationDoughnut = data?.participationDoughnut || [
    { label: 'Participated', value: 0, percent: 0, color: '#16A34A' },
    { label: 'Not Participated', value: 0, percent: 100, color: '#64748B' },
  ];

  return (
    <div className="w-full flex flex-col gap-6">
      {/* 1. Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
            <Bike className="w-3.5 h-3.5" />
            Overview Analytics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
          Sustainable Transport Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Database-verified sustainable transport metrics, walking distance tracking, and student participation rates
        </p>
      </div>

      {/* 2. Filters */}
      <AnalyticsFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters({ period: 'Monthly', startDate: '', endDate: '', department: 'All', campaignId: 'All' })}
      />

      {/* 3. Top 4 Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Approved Transport Activities */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Approved Activities</span>
            <CheckSquare className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400">
            {kpis.totalApprovedActivities.toLocaleString()}
          </div>
          <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1">
            <span>Period: {kpis.period || 'Monthly'}</span>
            {kpis.activitiesComparison && (
              <span className={`font-semibold ${
                kpis.activitiesComparison.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'
              }`}>
                {kpis.activitiesComparison.label}
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Total Distance Travelled */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Distance Travelled</span>
            <Route className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.totalDistanceKm.toLocaleString()} <span className="text-sm font-normal text-gray-400">km</span>
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Cumulative verified distance</span>
        </div>

        {/* Card 3: Average Distance Per Participating Student */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Average Distance</span>
            <Compass className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.avgDistancePerStudent} <span className="text-sm font-normal text-gray-400">km</span>
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Per participating student</span>
        </div>

        {/* Card 4: Participating Students */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Participating Students</span>
            <Users className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-teal-600 dark:text-teal-400">
            {kpis.participatingStudentsCount}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">
            {kpis.participationPct}% of {kpis.totalEligibleStudents} eligible students
          </span>
        </div>
      </div>

      {/* 4. Dedicated Section: Walking Instead of Petrol Car Travel */}
      <div className={`p-6 rounded-3xl border shadow-xs ${
        isDarkMode
          ? 'bg-[#0E291E] border-[#1E4336]'
          : 'bg-gradient-to-br from-[#F0FDF4] to-[#ECFDF5] border-[#BBF7D0]'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Footprints className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white flex items-center gap-2">
                <span>Walking Instead of Petrol Car Travel</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  Displacement Focus
                </span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Journeys where students actively chose walking as an alternative to motorized petrol car transit
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-400">
            <Car className="w-4 h-4 text-gray-400" />
            <span>Petrol Car Baseline Filter</span>
          </div>
        </div>

        {/* 4 Highlight Boxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="p-4 rounded-2xl bg-white/80 dark:bg-[#071E17]/80 border border-emerald-200/60 dark:border-[#1A4533] shadow-2xs">
            <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Total Walking Distance</span>
            <div className="text-xl sm:text-2xl font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400">
              {walkingStats.petrolCarReplacement.distanceKm.toLocaleString()} <span className="text-xs font-normal text-gray-400">km</span>
            </div>
            <span className="text-[10px] text-gray-400 mt-0.5 block">Replaced petrol car travel</span>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 dark:bg-[#071E17]/80 border border-emerald-200/60 dark:border-[#1A4533] shadow-2xs">
            <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Approved Walking Activities</span>
            <div className="text-xl sm:text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
              {walkingStats.petrolCarReplacement.approvedActivities}
            </div>
            <span className="text-[10px] text-gray-400 mt-0.5 block">Replaced petrol car</span>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 dark:bg-[#071E17]/80 border border-emerald-200/60 dark:border-[#1A4533] shadow-2xs">
            <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Participating Students</span>
            <div className="text-xl sm:text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
              {walkingStats.petrolCarReplacement.participatingStudents}
            </div>
            <span className="text-[10px] text-gray-400 mt-0.5 block">Walked instead of petrol car</span>
          </div>

          <div className="p-4 rounded-2xl bg-white/80 dark:bg-[#071E17]/80 border border-emerald-200/60 dark:border-[#1A4533] shadow-2xs">
            <span className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Average Walking Distance</span>
            <div className="text-xl sm:text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
              {walkingStats.petrolCarReplacement.avgDistanceKm} <span className="text-xs font-normal text-gray-400">km</span>
            </div>
            <span className="text-[10px] text-gray-400 mt-0.5 block">Per participating student</span>
          </div>
        </div>

        {/* Secondary Info Bar for All Walking Activities */}
        <div className="pt-3 border-t border-emerald-200/60 dark:border-[#1A4533] flex flex-wrap items-center justify-between text-xs gap-3">
          <div className="flex items-center gap-4 text-gray-600 dark:text-gray-300">
            <span className="font-semibold text-gray-700 dark:text-gray-200">
              Total Walking Distance (All Baselines):
            </span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {walkingStats.overall.distanceKm} km
            </span>
            <span className="text-gray-400">&bull;</span>
            <span>{walkingStats.overall.approvedActivities} total walking activities</span>
            <span className="text-gray-400">&bull;</span>
            <span>{walkingStats.overall.participatingStudents} students</span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-gray-400 italic">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Only trips explicitly tagged as Petrol Car replacement contribute to petrol-car displacement metrics.</span>
          </div>
        </div>
      </div>

      {/* 5. Walking Distance Over Time Bar Chart */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Walking Distance Over Time
            </h2>
            <p className="text-xs text-gray-400">
              Physical distance logged by students walking on campus ({chartMode === 'Weekly' ? 'Current Week: Mon – Sun' : 'Current Year: Jan – Dec'})
            </p>
          </div>

          {/* Toggle between Weekly and Monthly */}
          <div className="flex items-center p-1 rounded-xl bg-gray-100 dark:bg-[#061812] border border-gray-200 dark:border-[#1E4336] self-start sm:self-auto">
            <button
              onClick={() => setChartMode('Weekly')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                chartMode === 'Weekly'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              Weekly
            </button>
            <button
              onClick={() => setChartMode('Monthly')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                chartMode === 'Monthly'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        {/* Bar Chart Container */}
        <div className="w-full mt-2">
          <BarChart
            data={walkingChartData}
            unit="km"
            yAxisLabel="Distance"
            height={280}
            barColor="#16A34A"
            hoverColor="#15803D"
          />
        </div>
      </div>

      {/* 6. Doughnut Chart: Student Transport Participation */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Student Transport Participation
            </h2>
            <p className="text-xs text-gray-400">
              Proportion of registered eligible students with verified sustainable transport submissions
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-500/20">
            {kpis.totalEligibleStudents} Eligible Students
          </span>
        </div>

        {kpis.totalEligibleStudents === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            No registered eligible student accounts found.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            {/* Doughnut Chart */}
            <div className="md:col-span-6 flex items-center justify-center py-2">
              <DoughnutChart
                data={participationDoughnut}
                size={220}
                strokeWidth={28}
                centerLabel="Participated"
                centerValue={`${kpis.participationPct}%`}
                unit="students"
              />
            </div>

            {/* Participation Metrics Breakdown */}
            <div className="md:col-span-6 flex flex-col gap-3.5">
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071813] border border-gray-100 dark:border-[#1E4336] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-3.5 rounded-full bg-[#16A34A] shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">
                      Participated
                    </span>
                    <span className="text-[11px] text-gray-400">
                      Students with at least one approved transport activity
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400 block">
                    {kpis.participatingStudentsCount}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-400">
                    {kpis.participationPct}%
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071813] border border-gray-100 dark:border-[#1E4336] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-3.5 rounded-full bg-[#64748B] shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200 block">
                      Not Participated
                    </span>
                    <span className="text-[11px] text-gray-400">
                      Students without approved transport activity in selected period
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-base font-extrabold font-['Outfit'] text-gray-800 dark:text-gray-200 block">
                    {kpis.nonParticipatingCount}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-400">
                    {kpis.nonParticipationPct}%
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-gray-200/60 dark:border-[#1E4336]/60 text-[11px] text-gray-500 dark:text-gray-400 bg-white/40 dark:bg-transparent leading-relaxed">
                <span className="font-semibold text-gray-700 dark:text-gray-300">Participation Formula: </span>
                Participating students ({kpis.participatingStudentsCount}) &divide; Total eligible registered students ({kpis.totalEligibleStudents}) &times; 100 = {kpis.participationPct}%. Administrators and suspended accounts are excluded.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
