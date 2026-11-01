import React, { useState, useEffect } from 'react';
import {
  Recycle,
  CheckCircle2,
  Clock,
  Layers,
  Users,
  Trash2,
  ArrowRight,
  BarChart2,
  PieChart,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Box,
} from 'lucide-react';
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
    wasteCategory: 'All',
    activityType: 'All',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Distribution chart selected metric tab
  const [distributionMetric, setDistributionMetric] = useState('Waste Sent for Recycling');

  // Trend chart selected metric and period view
  const [trendMetric, setTrendMetric] = useState('Waste sent for recycling'); // 'Waste collected' | 'Waste segregated' | 'Waste sent for recycling' | 'Number of approved waste activities'
  const [trendPeriod, setTrendPeriod] = useState('Monthly'); // 'Weekly' | 'Monthly' | 'Yearly'

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWasteAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      } else {
        setError('Failed to retrieve waste analytics data from database.');
      }
    } catch (err) {
      setError('Could not connect to database analytics service.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    // Listen for live database updates from activity approvals or rejections
    const handleUpdate = () => {
      loadData();
    };
    window.addEventListener('ecotrack:data-updated', handleUpdate);
    return () => window.removeEventListener('ecotrack:data-updated', handleUpdate);
  }, [filters]);

  const kpis = data?.kpis || {
    totalApprovedActivities: 0,
    totalCollectedKg: 0,
    totalSegregatedKg: 0,
    totalRecycledKg: 0,
    participatingStudents: 0,
    pendingActivities: 0,
  };

  const distributionByMetric = data?.distributionByMetric || {};
  const currentMetricData = distributionByMetric[distributionMetric] || {
    totalQuantity: 0,
    categories: [
      { category: 'Plastic', quantity: 0, percentage: 0, color: '#10B981' },
      { category: 'Glass', quantity: 0, percentage: 0, color: '#06B6D4' },
      { category: 'Paper', quantity: 0, percentage: 0, color: '#F59E0B' },
      { category: 'Metal', quantity: 0, percentage: 0, color: '#6366F1' },
      { category: 'E-waste', quantity: 0, percentage: 0, color: '#EC4899' },
    ],
  };

  const recyclingOverview = data?.recyclingOverview || {
    plasticRecycledKg: 0,
    glassRecycledKg: 0,
    paperRecycledKg: 0,
    metalRecycledKg: 0,
    ewasteRecycledKg: 0,
    totalRecycledKg: 0,
  };

  const categoryParticipation = data?.categoryParticipation || [
    { category: 'Plastic', uniqueStudents: 0, recycledStudents: 0, segregatedStudents: 0, collectedStudents: 0, totalActivities: 0, color: '#10B981' },
    { category: 'Glass', uniqueStudents: 0, recycledStudents: 0, segregatedStudents: 0, collectedStudents: 0, totalActivities: 0, color: '#06B6D4' },
    { category: 'Paper', uniqueStudents: 0, recycledStudents: 0, segregatedStudents: 0, collectedStudents: 0, totalActivities: 0, color: '#F59E0B' },
    { category: 'Metal', uniqueStudents: 0, recycledStudents: 0, segregatedStudents: 0, collectedStudents: 0, totalActivities: 0, color: '#6366F1' },
    { category: 'E-waste', uniqueStudents: 0, recycledStudents: 0, segregatedStudents: 0, collectedStudents: 0, totalActivities: 0, color: '#EC4899' },
  ];

  // Prepare trend data for BarChart based on selected metric and period
  const rawTrendList = data?.trends?.[trendPeriod.toLowerCase()] || [];
  const trendChartData = rawTrendList.map((item) => {
    let val = 0;
    if (trendMetric === 'Waste collected') {
      val = item.collectedKg || 0;
    } else if (trendMetric === 'Waste segregated') {
      val = item.segregatedKg || 0;
    } else if (trendMetric === 'Waste sent for recycling') {
      val = item.recycledKg || 0;
    } else {
      val = item.activityCount || 0;
    }
    return {
      label: item.label,
      value: val,
      activityCount: item.activityCount || 0,
      studentCount: item.studentCount || 0,
    };
  });

  const trendUnit = trendMetric === 'Number of approved waste activities' ? 'activities' : 'kg';

  // Doughnut chart formatted data
  const doughnutData = currentMetricData.categories.map((c) => ({
    label: c.category,
    value: c.quantity,
    color: c.color,
  }));

  return (
    <div className="w-full flex flex-col gap-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
            Database-driven campus waste segregation audit, verified recycling quantities, and unique student participation
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#122E23] transition-colors shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* 2. Filters Bar */}
      <AnalyticsFilters
        filters={filters}
        onChange={setFilters}
        onReset={() =>
          setFilters({
            period: 'Monthly',
            startDate: '',
            endDate: '',
            department: 'All',
            campaignId: 'All',
            wasteCategory: 'All',
            activityType: 'All',
          })
        }
      />

      {error && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. TOP SIX STATISTICS CARDS                                              */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* Card 1: Total Approved Waste Activities */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Approved Activities</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div>
            <div className="text-2xl font-black font-['Outfit'] text-gray-900 dark:text-white">
              {kpis.totalApprovedActivities.toLocaleString()}
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Verified by administrators</span>
          </div>
        </div>

        {/* Card 2: Total Waste Collected */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Waste Collected</span>
            <Trash2 className="w-4 h-4 text-cyan-500" />
          </div>
          <div>
            <div className="text-2xl font-black font-['Outfit'] text-cyan-600 dark:text-cyan-400">
              {kpis.totalCollectedKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg</span>
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Gathered across campus</span>
          </div>
        </div>

        {/* Card 3: Total Waste Segregated */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Waste Segregated</span>
            <Layers className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <div className="text-2xl font-black font-['Outfit'] text-amber-600 dark:text-amber-400">
              {kpis.totalSegregatedKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg</span>
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Sorted into material streams</span>
          </div>
        </div>

        {/* Card 4: Total Waste Sent for Recycling */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Sent for Recycling</span>
            <Recycle className="w-4 h-4 text-emerald-500" />
          </div>
          <div>
            <div className="text-2xl font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400">
              {kpis.totalRecycledKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg</span>
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-medium">Diverted from campus landfill</span>
          </div>
        </div>

        {/* Card 5: Number of Participating Students */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Participating Students</span>
            <Users className="w-4 h-4 text-purple-500" />
          </div>
          <div>
            <div className="text-2xl font-black font-['Outfit'] text-purple-600 dark:text-purple-400">
              {kpis.participatingStudents.toLocaleString()}
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Unique student IDs in period</span>
          </div>
        </div>

        {/* Card 6: Pending Waste Activities */}
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <div className="text-2xl font-black font-['Outfit'] text-amber-500">
              {kpis.pendingActivities.toLocaleString()}
            </div>
            <span className="text-[11px] text-amber-500/80 mt-1 block font-medium">Excluded from approved stats</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. MAIN CHARTS: DOUGHNUT DISTRIBUTION & RECYCLING OVERVIEW                */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Doughnut Chart: Waste Distribution by Category */}
        <div className="lg:col-span-7 p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
                  Waste Distribution by Category
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Breakdown across Plastic, Glass, Paper, Metal, and E-waste
                </p>
              </div>

              {/* Metric Selector Pills */}
              <div className="inline-flex rounded-xl p-1 bg-gray-100 dark:bg-[#071F17] border border-gray-200 dark:border-[#1E4336] self-start sm:self-auto text-xs font-semibold">
                {['Waste Collected', 'Waste Segregated', 'Waste Sent for Recycling'].map((m) => (
                  <button
                    key={m}
                    onClick={() => setDistributionMetric(m)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      distributionMetric === m
                        ? 'bg-white dark:bg-[#0E2D22] text-emerald-600 dark:text-emerald-400 shadow-2xs font-bold'
                        : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                    }`}
                  >
                    {m.replace('Waste ', '')}
                  </button>
                ))}
              </div>
            </div>

            {currentMetricData.totalQuantity === 0 ? (
              <div className="py-16 text-center text-gray-400 flex flex-col items-center justify-center">
                <Box className="w-10 h-10 text-gray-300 dark:text-gray-600 mb-2" />
                <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">
                  No verified records for {distributionMetric}
                </span>
                <span className="text-xs text-gray-400 mt-1">
                  Once student submissions in this stage are approved, their material distribution will render here.
                </span>
              </div>
            ) : (
              <div className="flex flex-col md:flex-row items-center justify-around gap-6 pt-2">
                <DoughnutChart
                  data={doughnutData}
                  size={200}
                  strokeWidth={24}
                  centerLabel={distributionMetric.replace('Waste ', '')}
                  centerValue={`${currentMetricData.totalQuantity} kg`}
                  showLegend={false}
                  unit="kg"
                />

                <div className="w-full md:w-1/2 space-y-2">
                  <div className="flex items-center justify-between pb-1 border-b border-gray-100 dark:border-[#1E4336] text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <span>Category</span>
                    <div className="flex items-center gap-4">
                      <span>Weight</span>
                      <span>Share</span>
                    </div>
                  </div>
                  {currentMetricData.categories.map((cat) => (
                    <div
                      key={cat.category}
                      className="flex items-center justify-between text-xs py-1.5 px-2 rounded-xl hover:bg-gray-50 dark:hover:bg-[#122E23]/40 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {cat.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 font-mono">
                        <span className="font-bold text-gray-800 dark:text-gray-200">
                          {cat.quantity} kg
                        </span>
                        <span className="w-12 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                          {cat.percentage}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-[#1E4336] flex items-center justify-between text-xs text-gray-400">
            <span>Stage: {distributionMetric}</span>
            <span className="font-semibold text-gray-700 dark:text-gray-300">
              Total Recorded: {currentMetricData.totalQuantity} kg
            </span>
          </div>
        </div>

        {/* Section C: Waste Recycling Overview */}
        <div className="lg:col-span-5 p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
                  Waste Recycling Overview
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Verified material quantities dispatched to certified recycling streams
                </p>
              </div>
              <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <Recycle className="w-5 h-5" />
              </div>
            </div>

            <div className="space-y-3">
              {[
                { name: 'Plastic recycled', value: recyclingOverview.plasticRecycledKg, color: '#10B981' },
                { name: 'Glass recycled', value: recyclingOverview.glassRecycledKg, color: '#06B6D4' },
                { name: 'Paper recycled', value: recyclingOverview.paperRecycledKg, color: '#F59E0B' },
                { name: 'Metal recycled', value: recyclingOverview.metalRecycledKg, color: '#6366F1' },
                { name: 'E-waste recycled', value: recyclingOverview.ewasteRecycledKg, color: '#EC4899' },
              ].map((stream) => (
                <div
                  key={stream.name}
                  className="flex items-center justify-between p-3 rounded-2xl border border-gray-100 dark:border-[#1E4336]/60 bg-gray-50/50 dark:bg-[#071813]/60 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: stream.color }}
                    />
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {stream.name}
                    </span>
                  </div>
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    {stream.value} kg
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-gray-100 dark:border-[#1E4336] flex items-center justify-between">
            <div>
              <span className="text-[11px] text-gray-400 block">Total Verified Recycled</span>
              <span className="text-base font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400">
                {recyclingOverview.totalRecycledKg} kg
              </span>
            </div>
            <span className="text-[10px] text-gray-400 max-w-[200px] text-right">
              Physical material diverted from landfill without fabricated carbon formulas
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. BAR CHART: WASTE MANAGEMENT ACTIVITIES OVER TIME                       */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Waste Management Activities Over Time
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Historical trends grouped by selected calendar period and waste management stage
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Metric Selector Dropdown */}
            <select
              value={trendMetric}
              onChange={(e) => setTrendMetric(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071F17] text-xs font-semibold text-gray-800 dark:text-gray-200 focus:outline-emerald-500 cursor-pointer"
            >
              <option value="Waste collected">Metric: Waste collected (kg)</option>
              <option value="Waste segregated">Metric: Waste segregated (kg)</option>
              <option value="Waste sent for recycling">Metric: Waste sent for recycling (kg)</option>
              <option value="Number of approved waste activities">Metric: Approved activities count</option>
            </select>

            {/* Period Selector Tabs */}
            <div className="inline-flex rounded-xl p-1 bg-gray-100 dark:bg-[#071F17] border border-gray-200 dark:border-[#1E4336] text-xs font-semibold">
              {['Weekly', 'Monthly', 'Yearly'].map((p) => (
                <button
                  key={p}
                  onClick={() => setTrendPeriod(p)}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    trendPeriod === p
                      ? 'bg-white dark:bg-[#0E2D22] text-emerald-600 dark:text-emerald-400 shadow-2xs font-bold'
                      : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <BarChart
          data={trendChartData}
          unit={trendUnit}
          yAxisLabel={trendMetric}
          height={260}
          barColor="#10B981"
          hoverColor="#059669"
        />
      </div>

      {/* ========================================================================= */}
      {/* 6. CATEGORY-WISE STUDENT PARTICIPATION                                    */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Category-wise Student Participation
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Unique students actively participating in collection, segregation, and recycling per waste stream
            </p>
          </div>
          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            Total Unique Students: {kpis.participatingStudents}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {categoryParticipation.map((cp) => (
            <div
              key={cp.category}
              className="p-4 rounded-2xl border border-gray-100 dark:border-[#1E4336]/60 bg-gray-50/50 dark:bg-[#071813]/60 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-gray-900 dark:text-white">
                    {cp.category}
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: cp.color }}
                  />
                </div>
                <div className="text-2xl font-black font-['Outfit'] text-gray-900 dark:text-white">
                  {cp.uniqueStudents}
                </div>
                <span className="text-[10px] text-gray-400 block mt-0.5">
                  Unique participating students
                </span>
              </div>

              <div className="mt-3 pt-2.5 border-t border-gray-200/60 dark:border-[#1E4336] text-[11px] space-y-1 text-gray-500 dark:text-gray-400">
                <div className="flex justify-between">
                  <span>Recycled:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{cp.recycledStudents}</span>
                </div>
                <div className="flex justify-between">
                  <span>Segregated:</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">{cp.segregatedStudents}</span>
                </div>
                <div className="flex justify-between">
                  <span>Collected:</span>
                  <span className="font-semibold text-cyan-600 dark:text-cyan-400">{cp.collectedStudents}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 7. DEPARTMENT COMPARISONS                                                  */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Department-wise Waste Diversion
          </h2>
          <p className="text-xs text-gray-400 mb-4">Total verified recycling volume across campus academic departments (kg)</p>
          <BarChart data={data?.departmentComparison || []} unit="kg" yAxisLabel="Recycled" height={220} />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Campaign-wise Recycling Impact
          </h2>
          <p className="text-xs text-gray-400 mb-4">Drives and marathons driving campus waste segregation (kg)</p>
          <BarChart data={data?.campaignComparison || []} unit="kg" yAxisLabel="Recycled" height={220} />
        </div>
      </div>
    </div>
  );
}
