import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, CheckCircle2, RotateCcw, MapPin, Eye, Filter } from 'lucide-react';
import BarChart from '../charts/BarChart';
import DoughnutChart from '../charts/DoughnutChart';
import LineChart from '../charts/LineChart';
import AnalyticsFilters from '../AnalyticsFilters';
import { fetchReportAnalyticsApi } from '../../../services/admin';

export default function EnvironmentalReportsAnalytics({ isDarkMode = false }) {
  const [filters, setFilters] = useState({
    status: 'All',
    category: 'All',
    startDate: '',
    endDate: '',
    location: '',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchReportAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load report analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const kpis = data?.kpis || {
    totalReports: 0,
    pending: 0,
    underReview: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
    averageResolutionTime: 'N/A',
  };

  const reports = data?.reports || [];
  const locationBreakdown = data?.locationBreakdown || [];

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            Overview Analytics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
          Environmental Reports Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Student incident reporting trends, facilities resolution turnaround, and campus hotspot monitoring
        </p>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          <Filter className="w-4 h-4" />
          <span>Report Filters</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-500 dark:text-gray-400">Status:</span>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Under Review">Under Review</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-500 dark:text-gray-400">Category:</span>
            <select
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500 max-w-[180px] truncate"
            >
              <option value="All">All Categories</option>
              <option value="Garbage dumping or overflowing bins">Overflowing Bins</option>
              <option value="Waste mismanagement">Waste Mismanagement</option>
              <option value="Water pollution">Water Pollution</option>
              <option value="Open waste burning">Open Waste Burning</option>
              <option value="Damaged trees or green spaces">Damaged Trees / Green Spaces</option>
              <option value="Water leakage">Water Leakage</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Location search */}
          <div className="flex items-center gap-1.5">
            <span className="text-gray-500 dark:text-gray-400">Location:</span>
            <input
              type="text"
              placeholder="e.g. Library, Quad"
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 text-xs focus:outline-emerald-500 w-32"
            />
          </div>

          <button
            onClick={() => setFilters({ status: 'All', category: 'All', startDate: '', endDate: '', location: '' })}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white border border-gray-200 dark:border-[#1E4336] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-gray-400 block">Total Reports</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
            {kpis.totalReports}
          </div>
          <span className="text-[10px] text-gray-400">Observed issues</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-amber-500 block">Pending</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-amber-500 mt-1">
            {kpis.pending}
          </div>
          <span className="text-[10px] text-amber-500/80">Awaiting triage</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-yellow-500 block">Under Review</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-yellow-500 mt-1">
            {kpis.underReview}
          </div>
          <span className="text-[10px] text-gray-400">Assigned inspector</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-blue-500 block">In Progress</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-blue-500 mt-1">
            {kpis.inProgress}
          </div>
          <span className="text-[10px] text-blue-500/80">Facilities action</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block">Resolved</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400 mt-1">
            {kpis.resolved}
          </div>
          <span className="text-[10px] text-emerald-500 font-medium">Issue remediated</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-rose-500 block">Rejected</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-rose-500 mt-1">
            {kpis.rejected}
          </div>
          <span className="text-[10px] text-gray-400">Unverified / duplicate</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 block">Avg Resolution</span>
          <div className="text-lg font-extrabold font-['Outfit'] text-teal-600 dark:text-teal-400 mt-1.5 truncate">
            {kpis.averageResolutionTime}
          </div>
          <span className="text-[10px] text-gray-400">Response speed</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Reports by Issue Category
          </h2>
          <p className="text-xs text-gray-400 mb-4">Frequency of environmental problems observed</p>
          <BarChart data={data?.reportsByCategory || []} unit="reports" yAxisLabel="Reports" height={230} barColor="#F59E0B" />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              Resolution Status Distribution
            </h2>
            <p className="text-xs text-gray-400 mb-4">Proportion of resolved vs active campus reports</p>
            <DoughnutChart data={data?.statusDistribution || []} size={170} centerLabel="Reports" />
          </div>
        </div>
      </div>

      {/* Campus Location Breakdown Map / List */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <div className="flex items-center gap-2 mb-1">
          <MapPin className="w-4 h-4 text-emerald-600" />
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white">
            Campus Hotspot Location Breakdown
          </h2>
        </div>
        <p className="text-xs text-gray-400 mb-4">
          Reported locations based on student submissions across physical campus zones
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {locationBreakdown.map((loc, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-gray-100 dark:border-[#1E4336] bg-gray-50/50 dark:bg-[#071813] flex items-center justify-between"
            >
              <div className="flex items-center gap-2 truncate">
                <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span className="font-semibold text-xs text-gray-800 dark:text-gray-200 truncate">{loc.label}</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                {loc.value} reports
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Reports Table */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-x-auto">
        <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
          Environmental Incident Monitoring Roster
        </h2>
        <p className="text-xs text-gray-400 mb-4">
          Direct MySQL records, observation dates, resolution notes, and tracking IDs
        </p>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Reference ID</th>
              <th className="pb-3">Report Title</th>
              <th className="pb-3">Category</th>
              <th className="pb-3">Campus Location</th>
              <th className="pb-3">Observed Date</th>
              <th className="pb-3">Current Status</th>
              <th className="pb-3 text-right">Resolution Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/60">
            {reports.map((r) => (
              <tr key={r.id} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/40 transition-colors">
                <td className="py-3 font-mono font-bold text-gray-700 dark:text-gray-300">{r.referenceId}</td>
                <td className="py-3 font-semibold text-gray-900 dark:text-white max-w-[220px] truncate">{r.title}</td>
                <td className="py-3 text-gray-600 dark:text-gray-400 max-w-[160px] truncate">{r.category}</td>
                <td className="py-3 text-gray-600 dark:text-gray-300 max-w-[160px] truncate">{r.location}</td>
                <td className="py-3 text-gray-400">{r.dateObserved}</td>
                <td className="py-3">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    r.status === 'Resolved'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : r.status === 'In Progress'
                      ? 'bg-blue-500/15 text-blue-500'
                      : r.status === 'Under Review'
                      ? 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400'
                      : r.status === 'Rejected'
                      ? 'bg-rose-500/15 text-rose-500'
                      : 'bg-amber-500/15 text-amber-600'
                  }`}>
                    {r.status}
                  </span>
                </td>
                <td className="py-3 text-right font-medium text-gray-500 dark:text-gray-400">
                  {r.resolutionTime}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
