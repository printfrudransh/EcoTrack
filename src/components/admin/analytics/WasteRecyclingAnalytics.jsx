import React, { useState, useEffect } from 'react';
import { Recycle, CheckCircle, Clock, AlertCircle, ArrowUpRight } from 'lucide-react';
import BarChart from '../charts/BarChart';
import DoughnutChart from '../charts/DoughnutChart';
import AnalyticsFilters from '../AnalyticsFilters';
import { fetchWasteAnalyticsApi } from '../../../services/admin';

export default function WasteRecyclingAnalytics({ isDarkMode = false }) {
  const [filters, setFilters] = useState({
    period: 'Monthly',
    startDate: '',
    endDate: '',
    department: 'All',
    campaignId: 'All',
    wasteType: 'All',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWasteAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      } else {
        setError('Failed to retrieve waste analytics data.');
      }
    } catch (err) {
      setError('Could not connect to database analytics service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const kpis = data?.kpis || {
    totalRecordedKg: 0,
    totalRecycledKg: 0,
    pendingActivities: 0,
    approvedActivities: 0,
    overallRecyclingRate: null,
  };

  const categories = data?.categoryBreakdown || [];

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            Overview Analytics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
          Waste & Recycling Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Campus-wide waste segregation audit, verified recycling quantities, and departmental diverted landfill rates
        </p>
      </div>

      {/* Filters */}
      <AnalyticsFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters({ period: 'Monthly', startDate: '', endDate: '', department: 'All', campaignId: 'All', wasteType: 'All' })}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Waste Recorded</span>
            <Recycle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.totalRecordedKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg</span>
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Logged by students & faculty</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Waste Recycled</span>
            <CheckCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400">
            {kpis.totalRecycledKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg</span>
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-medium">Verified diverted from landfill</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Overall Recycling Rate</span>
            <ArrowUpRight className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-teal-600 dark:text-teal-400">
            {kpis.overallRecyclingRate !== null ? `${kpis.overallRecyclingRate}%` : 'N/A'}
          </div>
          <span className="text-[10px] text-gray-400 mt-1 block">Verified / Recorded × 100</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Approved Activities</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.approvedActivities}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Admin verified submissions</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Pending Verification</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-amber-500">
            {kpis.pendingActivities}
          </div>
          <span className="text-[11px] text-amber-500/80 mt-1 block font-medium">Under active review</span>
        </div>
      </div>

      {/* Doughnut Charts Grid for Each Waste Category */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
          Category-wise Recycling Rates
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
          Verified recycled vs remaining unsegregated quantities per material stream
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => {
            const chartData = [
              { label: 'Recycled', value: cat.recycled, color: '#16A34A' },
              { label: 'Remaining', value: cat.remaining, color: '#E2E8F0' },
            ];

            return (
              <div
                key={cat.key}
                className="p-5 rounded-2xl border border-gray-100 dark:border-[#1E4336]/60 bg-gray-50/50 dark:bg-[#071813]/60 flex flex-col items-center"
              >
                <div className="w-full flex items-center justify-between mb-4">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">{cat.category}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    {cat.rate !== null ? `${cat.rate}% Rate` : 'N/A'}
                  </span>
                </div>

                <DoughnutChart
                  data={chartData}
                  size={150}
                  strokeWidth={18}
                  centerValue={cat.rate !== null ? `${cat.rate}%` : 'N/A'}
                  centerLabel="Recycled"
                  showLegend={false}
                />

                <div className="w-full grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-gray-200/60 dark:border-[#1E4336] text-xs">
                  <div>
                    <span className="text-[10px] text-gray-400 block">Total Recorded</span>
                    <span className="font-bold text-gray-800 dark:text-gray-200">{cat.recorded} kg</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 block">Verified Recycled</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">{cat.recycled} kg</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Charts Row: Recycled Over Time & Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Waste Recycled Over Time
          </h2>
          <p className="text-xs text-gray-400 mb-4">Monthly verified diversion trends (kg)</p>
          <BarChart data={data?.recycledOverTime || []} unit="kg" yAxisLabel="Waste Recycled" height={240} />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              Waste Category Distribution
            </h2>
            <p className="text-xs text-gray-400 mb-4">Verified recycling volume across materials</p>
            <DoughnutChart
              data={data?.categoryDistribution || []}
              size={180}
              unit="kg"
              centerLabel="Recycled"
            />
          </div>
        </div>
      </div>

      {/* Department & Campaign Comparisons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Department-wise Recycling Comparison
          </h2>
          <p className="text-xs text-gray-400 mb-4">Quantity recycled by academic department</p>
          <BarChart data={data?.departmentComparison || []} unit="kg" yAxisLabel="Recycled" height={220} />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Campaign-wise Recycling Impact
          </h2>
          <p className="text-xs text-gray-400 mb-4">Cleanups and drives driving waste diversion</p>
          <BarChart data={data?.campaignComparison || []} unit="kg" yAxisLabel="Recycled" height={220} />
        </div>
      </div>

      {/* Detailed Material Streams Table */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-x-auto">
        <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
          Detailed Waste & Recycling Records
        </h2>
        <p className="text-xs text-gray-400 mb-4">
          Verified MySQL aggregated weights, landfill residual, and activity counts
        </p>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Waste Category</th>
              <th className="pb-3">Total Recorded</th>
              <th className="pb-3">Verified Recycled</th>
              <th className="pb-3">Remaining Unsegregated</th>
              <th className="pb-3">Recycling Rate</th>
              <th className="pb-3 text-right">Approved Activities</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/60">
            {categories.map((c) => (
              <tr key={c.key} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/40 transition-colors">
                <td className="py-3 font-bold text-gray-900 dark:text-white">{c.category}</td>
                <td className="py-3 text-gray-700 dark:text-gray-300">{c.recorded} kg</td>
                <td className="py-3 font-semibold text-emerald-600 dark:text-emerald-400">{c.recycled} kg</td>
                <td className="py-3 text-gray-500">{c.remaining} kg</td>
                <td className="py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    c.rate >= 80 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/15 text-amber-600'
                  }`}>
                    {c.rate !== null ? `${c.rate}%` : 'N/A'}
                  </span>
                </td>
                <td className="py-3 text-right font-semibold text-gray-800 dark:text-gray-200">
                  {c.approvedActivities}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
