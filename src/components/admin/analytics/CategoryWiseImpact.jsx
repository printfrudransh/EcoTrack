import React, { useState, useEffect } from 'react';
import { Layers, CheckCircle2, Clock, XCircle, Award } from 'lucide-react';
import BarChart from '../charts/BarChart';
import StackedBarChart from '../charts/StackedBarChart';
import AnalyticsFilters from '../AnalyticsFilters';
import { fetchCategoryAnalyticsApi } from '../../../services/admin';

export default function CategoryWiseImpact({ isDarkMode = false }) {
  const [filters, setFilters] = useState({
    period: 'Monthly',
    startDate: '',
    endDate: '',
    department: 'All',
    campaignId: 'All',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchCategoryAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load category analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const kpis = data?.kpis || {
    totalActivities: 0,
    approvedActivities: 0,
    pendingActivities: 0,
    rejectedActivities: 0,
    mostActiveCategory: 'N/A',
  };

  const breakdown = data?.breakdown || [];

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30">
            Overview Analytics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
          Category-wise Impact
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Comparative performance analysis across all 5 official campus sustainability categories
        </p>
      </div>

      {/* Filters */}
      <AnalyticsFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters({ period: 'Monthly', startDate: '', endDate: '', department: 'All', campaignId: 'All' })}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Activities</span>
            <Layers className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.totalActivities}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Submissions across 5 streams</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Approved Activities</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400">
            {kpis.approvedActivities}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-medium">Verified achievements</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-amber-500">
            {kpis.pendingActivities}
          </div>
          <span className="text-[11px] text-amber-500/80 mt-1 block font-medium">Under active review</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Rejected Submissions</span>
            <XCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-rose-500">
            {kpis.rejectedActivities}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Failed verification criteria</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Most Active Category</span>
            <Award className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-lg font-bold font-['Outfit'] text-teal-600 dark:text-teal-400 truncate">
            {kpis.mostActiveCategory}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Highest campus submissions</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Category-wise Activity Count
          </h2>
          <p className="text-xs text-gray-400 mb-4">Total submissions per environmental category</p>
          <BarChart data={data?.categoryCounts || []} unit="submissions" yAxisLabel="Submissions" height={240} barColor="#8B5CF6" />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Category-wise Approval Distribution
          </h2>
          <p className="text-xs text-gray-400 mb-4">Approved, pending review, and rejected submission stacked breakdown</p>
          <StackedBarChart data={data?.approvalDistribution || []} height={240} />
        </div>
      </div>

      {/* Detailed Breakdown Table */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-x-auto">
        <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
          Detailed Category Performance Roster
        </h2>
        <p className="text-xs text-gray-400 mb-4">
          Independent environmental quantities, distinct units, and student engagement per category
        </p>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Category Name</th>
              <th className="pb-3">Total Submissions</th>
              <th className="pb-3 text-emerald-600">Approved</th>
              <th className="pb-3 text-amber-500">Pending</th>
              <th className="pb-3 text-rose-500">Rejected</th>
              <th className="pb-3">Active Students</th>
              <th className="pb-3 text-right">Verified Quantity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/60">
            {breakdown.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/40 transition-colors">
                <td className="py-3.5 font-bold text-gray-900 dark:text-white">{c.name}</td>
                <td className="py-3.5 font-semibold text-gray-700 dark:text-gray-300">{c.total}</td>
                <td className="py-3.5 font-bold text-emerald-600 dark:text-emerald-400">{c.approved}</td>
                <td className="py-3.5 font-medium text-amber-500">{c.pending}</td>
                <td className="py-3.5 font-medium text-rose-500">{c.rejected}</td>
                <td className="py-3.5 text-gray-600 dark:text-gray-400">{c.participatingStudents} students</td>
                <td className="py-3.5 text-right font-bold text-gray-900 dark:text-white">
                  {c.verifiedQuantity} <span className="text-[11px] font-normal text-gray-400">{c.unit}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
