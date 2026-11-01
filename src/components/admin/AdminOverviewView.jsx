import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Leaf,
  Hourglass,
  CheckCircle2,
  Recycle,
  Trees,
  Droplet,
  Zap,
  Info,
  Clock,
  ArrowRight,
  BarChart3,
  Calendar,
  ChevronDown,
  Check,
  Edit3,
  Award,
} from 'lucide-react';
import BarChart from './charts/BarChart';
import OverallRecyclingCard from './charts/OverallRecyclingCard';
import MiniSparkline from './charts/MiniSparkline';
import CampusBannerIllustration from './CampusBannerIllustration';
import {
  fetchAdminOverviewApi,
  fetchEnvironmentalImpactApi,
  fetchRecentAdminActionsApi,
  fetchCampaignSummaryApi,
} from '../../services/admin';

export default function AdminOverviewView({
  onNavigateTab,
}) {
  // Time period & Date states for header controls
  const [period, setPeriod] = useState('Monthly'); // 'Daily' | 'Monthly' | 'Yearly'
  const [selectedMonth, setSelectedMonth] = useState('11'); // 1-12
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedDate, setSelectedDate] = useState('2026-11-01');

  // Overview KPI states
  const [statsData, setStatsData] = useState(null);
  const [recyclingOverview, setRecyclingOverview] = useState(null);

  // Main Graph states
  const [graphMetric, setGraphMetric] = useState('Waste Recycled');
  const [graphPeriod, setGraphPeriod] = useState('Monthly');
  const [graphData, setGraphData] = useState([]);
  const [graphUnit, setGraphUnit] = useState('kg');

  // Recent Admin Actions & Campaign Summary states
  const [recentActions, setRecentActions] = useState([]);
  const [campaignSummary, setCampaignSummary] = useState(null);

  // UI States
  const [infoTooltip, setInfoTooltip] = useState(false);

  // 1. Load Overview KPIs from MySQL
  const loadOverviewStats = useCallback(async () => {
    try {
      const res = await fetchAdminOverviewApi({
        period,
        month: selectedMonth,
        year: selectedYear,
        date: selectedDate,
      });
      if (res.success && res.stats) {
        setStatsData(res.stats);
        if (res.recyclingOverview) {
          setRecyclingOverview(res.recyclingOverview);
        }
      }
    } catch (err) {
      console.error('Failed to load overview KPIs:', err);
    }
  }, [period, selectedMonth, selectedYear, selectedDate]);

  // 2. Load Environmental Impact Graph from MySQL
  const loadEnvironmentalImpact = useCallback(async () => {
    try {
      const res = await fetchEnvironmentalImpactApi({
        metric: graphMetric,
        period: graphPeriod,
        year: selectedYear,
        month: selectedMonth,
        date: selectedDate,
      });
      if (res.success) {
        setGraphData(res.data || []);
        setGraphUnit(res.unit || '');
      }
    } catch (err) {
      console.error('Failed to load environmental impact graph:', err);
    }
  }, [graphMetric, graphPeriod, selectedYear, selectedMonth, selectedDate]);

  // 3. Load Recent Actions and Campaign Summary from MySQL
  const loadRecentAndCampaigns = useCallback(async () => {
    try {
      const [actRes, campRes] = await Promise.all([
        fetchRecentAdminActionsApi(5),
        fetchCampaignSummaryApi(),
      ]);
      if (actRes.success && actRes.actions) {
        setRecentActions(actRes.actions);
      }
      if (campRes.success && campRes.summary) {
        setCampaignSummary(campRes.summary);
      }
    } catch (err) {
      console.error('Failed to load actions or campaign summary:', err);
    }
  }, []);

  // Synchronize all data
  const refreshAllData = useCallback(() => {
    loadOverviewStats();
    loadEnvironmentalImpact();
    loadRecentAndCampaigns();
  }, [loadOverviewStats, loadEnvironmentalImpact, loadRecentAndCampaigns]);

  // Initial and trigger effects
  useEffect(() => {
    loadOverviewStats();
  }, [loadOverviewStats]);

  useEffect(() => {
    loadEnvironmentalImpact();
  }, [loadEnvironmentalImpact]);

  useEffect(() => {
    loadRecentAndCampaigns();
  }, [loadRecentAndCampaigns]);

  // Real-Time / Automatic statistic update strategy:
  // 1. Poll every 12 seconds for background changes (e.g. student registrations, submissions)
  // 2. Refresh immediately on window focus
  // 3. Refresh immediately on custom 'ecotrack:data-updated' event
  useEffect(() => {
    const intervalId = setInterval(() => {
      refreshAllData();
    }, 12000);

    const handleFocus = () => {
      refreshAllData();
    };

    const handleDataUpdated = () => {
      refreshAllData();
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('ecotrack:data-updated', handleDataUpdated);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('ecotrack:data-updated', handleDataUpdated);
    };
  }, [refreshAllData]);

  // Fallback / Zero-state representation (Strict requirement: Display 0 if database is empty)
  const stats = statsData || {
    totalStudents: { value: 0 },
    totalActivities: { value: 0 },
    pendingActivities: { value: 0 },
    approvedActivities: { value: 0 },
    wasteRecycled: { value: 0, unit: 'kg' },
    treesPlanted: { value: 0, unit: 'trees' },
    waterConserved: { value: 0, unit: 'L' },
    energySaved: { value: 0, unit: 'kWh' },
  };

  return (
    <div className="w-full flex flex-col gap-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* ========================================================================= */}
      {/* 4.1 HEADER BANNER (With Illustrated Nature Backdrop & Date Selectors)     */}
      {/* ========================================================================= */}
      <div className="relative rounded-3xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] p-6 sm:p-7 shadow-xs overflow-hidden">
        {/* Rolling Hills & Campus Building Vector Artwork in Header Background */}
        <div className="absolute inset-y-0 right-0 w-full sm:w-2/3 lg:w-1/2 pointer-events-none select-none opacity-85 dark:opacity-30">
          <CampusBannerIllustration className="w-full h-full" />
        </div>

        {/* Header Content */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Title & Subtitle with EcoTrack Emblem */}
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
              <Leaf className="w-6 h-6 fill-emerald-600/20" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white tracking-tight">
                Admin Dashboard – Overview
              </h1>
              <p className="text-xs sm:text-sm text-[#728078] dark:text-gray-400 mt-0.5">
                Monitor, analyze and manage campus sustainability activities.
              </p>
            </div>
          </div>

          {/* Date & Period Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Date / Month / Year selector adapted to period */}
            {period === 'Daily' ? (
              <div className="relative flex items-center">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="pl-3.5 pr-3 py-2 rounded-xl text-xs font-semibold border border-[#DCEBDD] dark:border-[#1E4336] bg-white/90 dark:bg-[#071F17] text-[#172B22] dark:text-gray-200 shadow-xs cursor-pointer focus:outline-none backdrop-blur-xs hover:border-emerald-500 transition-colors"
                />
              </div>
            ) : period === 'Yearly' ? (
              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="appearance-none pl-3.5 pr-8 py-2 rounded-xl text-xs font-semibold border border-[#DCEBDD] dark:border-[#1E4336] bg-white/90 dark:bg-[#071F17] text-[#172B22] dark:text-gray-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none backdrop-blur-xs"
                >
                  <option value="2027">2027</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" />
              </div>
            ) : (
              // Monthly: Select Month & Year (Nov 2026 matching reference)
              <div className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white/90 dark:bg-[#071F17] shadow-xs text-xs backdrop-blur-xs hover:border-emerald-500 transition-colors">
                <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-transparent font-bold text-[#172B22] dark:text-gray-200 cursor-pointer focus:outline-none pr-1"
                >
                  <option value="1">Jan</option>
                  <option value="2">Feb</option>
                  <option value="3">Mar</option>
                  <option value="4">Apr</option>
                  <option value="5">May</option>
                  <option value="6">Jun</option>
                  <option value="7">Jul</option>
                  <option value="8">Aug</option>
                  <option value="9">Sep</option>
                  <option value="10">Oct</option>
                  <option value="11">Nov</option>
                  <option value="12">Dec</option>
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="bg-transparent font-bold text-[#172B22] dark:text-gray-200 cursor-pointer focus:outline-none"
                >
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2027">2027</option>
                </select>
                <ChevronDown className="w-3 h-3 text-gray-400 pointer-events-none ml-1" />
              </div>
            )}

            {/* Time-period selector: Daily / Monthly / Yearly */}
            <div className="relative">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="appearance-none pl-3.5 pr-8 py-2 rounded-xl text-xs font-semibold border border-[#DCEBDD] dark:border-[#1E4336] bg-white/90 dark:bg-[#071F17] text-[#172B22] dark:text-gray-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none backdrop-blur-xs"
              >
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily</option>
                <option value="Yearly">Yearly</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" />
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. OVERVIEW STATISTIC CARDS (Two Rows of Four with Mini Trend Sparklines) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* ROW 1: Card 1 - Total Students */}
        <div
          onClick={() => onNavigateTab?.('users')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E6F8EC] dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 shrink-0 shadow-xs">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Total Students</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.totalStudents?.value?.toLocaleString() || 0}
                </div>
              </div>
            </div>
            {stats.totalStudents?.trend ? (
              <div className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>↑</span>
                <span>{stats.totalStudents.trend.label}</span>
              </div>
            ) : (
              <span className="mt-3 text-[11px] text-[#728078]">Active student roster</span>
            )}
          </div>
          <MiniSparkline color="#16A34A" gradientId="spark-students" isPositive={true} width={76} height={34} />
        </div>

        {/* ROW 1: Card 2 - Total Activities */}
        <div
          onClick={() => onNavigateTab?.('activities')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E6F8EC] dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 shrink-0 shadow-xs">
                <Leaf className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Total Activities</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.totalActivities?.value?.toLocaleString() || 0}
                </div>
              </div>
            </div>
            {stats.totalActivities?.trend ? (
              <div className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>↑</span>
                <span>{stats.totalActivities.trend.label}</span>
              </div>
            ) : (
              <span className="mt-3 text-[11px] text-[#728078]">Logged campus actions</span>
            )}
          </div>
          <MiniSparkline color="#16A34A" gradientId="spark-activities" isPositive={true} width={76} height={34} />
        </div>

        {/* ROW 1: Card 3 - Pending Activities */}
        <div
          onClick={() => onNavigateTab?.('activities')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#FEF3C7] dark:bg-amber-950/60 flex items-center justify-center text-amber-500 shrink-0 shadow-xs">
                <Hourglass className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Pending Activities</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.pendingActivities?.value?.toLocaleString() || 0}
                </div>
              </div>
            </div>
            <span className="mt-3 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              Awaiting verification
            </span>
          </div>
          <MiniSparkline color="#F59E0B" gradientId="spark-pending" isPositive={true} width={76} height={34} />
        </div>

        {/* ROW 1: Card 4 - Approved Activities */}
        <div
          onClick={() => onNavigateTab?.('activities')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E6F8EC] dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 shrink-0 shadow-xs">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Approved Activities</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.approvedActivities?.value?.toLocaleString() || 0}
                </div>
              </div>
            </div>
            {stats.approvedActivities?.trend ? (
              <div className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>↑</span>
                <span>{stats.approvedActivities.trend.label}</span>
              </div>
            ) : (
              <span className="mt-3 text-[11px] text-[#728078]">Verified achievements</span>
            )}
          </div>
          <MiniSparkline color="#16A34A" gradientId="spark-approved" isPositive={true} width={76} height={34} />
        </div>

        {/* ROW 2: Card 5 - Waste Recycled (kg) */}
        <div
          onClick={() => onNavigateTab?.('analytics-waste')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E6F8EC] dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 shrink-0 shadow-xs">
                <Recycle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Waste Recycled</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.wasteRecycled?.value?.toLocaleString() || 0} kg
                </div>
              </div>
            </div>
            {stats.wasteRecycled?.trend ? (
              <div className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>↑</span>
                <span>{stats.wasteRecycled.trend.label}</span>
              </div>
            ) : (
              <span className="mt-3 text-[11px] text-[#728078]">Verified campus recycling</span>
            )}
          </div>
          <MiniSparkline color="#16A34A" gradientId="spark-waste" isPositive={true} width={76} height={34} />
        </div>

        {/* ROW 2: Card 6 - Trees Planted */}
        <div
          onClick={() => onNavigateTab?.('analytics-categories')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E6F8EC] dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 shrink-0 shadow-xs">
                <Trees className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Trees Planted</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.treesPlanted?.value?.toLocaleString() || 0}
                </div>
              </div>
            </div>
            {stats.treesPlanted?.trend ? (
              <div className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>↑</span>
                <span>{stats.treesPlanted.trend.label}</span>
              </div>
            ) : (
              <span className="mt-3 text-[11px] text-[#728078]">Verified native trees</span>
            )}
          </div>
          <MiniSparkline color="#16A34A" gradientId="spark-trees" isPositive={true} width={76} height={34} />
        </div>

        {/* ROW 2: Card 7 - Water Conserved (L) */}
        <div
          onClick={() => onNavigateTab?.('analytics-water-energy')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E0F2FE] dark:bg-sky-950/60 flex items-center justify-center text-sky-500 shrink-0 shadow-xs">
                <Droplet className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Water Conserved</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.waterConserved?.value?.toLocaleString() || 0} L
                </div>
              </div>
            </div>
            {stats.waterConserved?.trend ? (
              <div className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>↑</span>
                <span>{stats.waterConserved.trend.label}</span>
              </div>
            ) : (
              <span className="mt-3 text-[11px] text-[#728078]">Verified water savings</span>
            )}
          </div>
          <MiniSparkline color="#0EA5E9" gradientId="spark-water" isPositive={true} width={76} height={34} />
        </div>

        {/* ROW 2: Card 8 - Energy Saved (kWh) */}
        <div
          onClick={() => onNavigateTab?.('analytics-water-energy')}
          className="p-5 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex flex-col justify-between h-full">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#FEF3C7] dark:bg-amber-950/60 flex items-center justify-center text-amber-500 shrink-0 shadow-xs">
                <Zap className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#728078] dark:text-gray-400">Energy Saved</span>
                <div className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-[#172B22] dark:text-white mt-0.5 leading-none">
                  {stats.energySaved?.value?.toLocaleString() || 0} kWh
                </div>
              </div>
            </div>
            {stats.energySaved?.trend ? (
              <div className="mt-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <span>↑</span>
                <span>{stats.energySaved.trend.label}</span>
              </div>
            ) : (
              <span className="mt-3 text-[11px] text-[#728078]">Verified electricity savings</span>
            )}
          </div>
          <MiniSparkline color="#F59E0B" gradientId="spark-energy" isPositive={true} width={76} height={34} />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. MID-SECTION: Environmental Impact Over Time + Overall Recycling Rate   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column (67% width): Environmental Impact Over Time Graph */}
        <div className="lg:col-span-8 p-6 rounded-3xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs flex flex-col justify-between">
          <div>
            {/* Graph Header and Selectors */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <h2 className="text-lg sm:text-xl font-bold font-['Outfit'] text-[#172B22] dark:text-white">
                  Environmental Impact Over Time
                </h2>
                <button
                  onClick={() => setInfoTooltip(!infoTooltip)}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors cursor-pointer"
                  title="Graph Information"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>

              {/* Graph Controls */}
              <div className="flex items-center gap-2.5">
                {/* Metric Selector Dropdown */}
                <div className="relative">
                  <select
                    value={graphMetric}
                    onChange={(e) => setGraphMetric(e.target.value)}
                    className="appearance-none pl-3.5 pr-8 py-1.5 rounded-xl text-xs font-semibold border border-[#DCEBDD] dark:border-[#1E4336] bg-[#F8FAF7] dark:bg-[#071813] text-[#172B22] dark:text-gray-200 cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none"
                  >
                    <option value="Waste Recycled">Waste Recycled</option>
                    <option value="Trees Planted">Trees Planted</option>
                    <option value="Water Conserved">Water Conserved</option>
                    <option value="Energy Saved">Energy Saved</option>
                    <option value="Estimated CO₂e Avoided">Estimated CO₂e Avoided</option>
                    <option value="Approved Activities">Approved Activities</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" />
                </div>

                {/* Time Selector Dropdown */}
                <div className="relative">
                  <select
                    value={graphPeriod}
                    onChange={(e) => setGraphPeriod(e.target.value)}
                    className="appearance-none pl-3.5 pr-8 py-1.5 rounded-xl text-xs font-semibold border border-[#DCEBDD] dark:border-[#1E4336] bg-[#F8FAF7] dark:bg-[#071813] text-[#172B22] dark:text-gray-200 cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Daily">Daily</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" />
                </div>
              </div>
            </div>

            {/* Info Banner when clicked */}
            {infoTooltip && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-[#122E23] border border-emerald-200 dark:border-[#1E4336] text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                <span>
                  Displays verified campus environmental impact measurements extracted directly from approved MySQL activity submissions.
                </span>
                <button onClick={() => setInfoTooltip(false)} className="font-bold underline ml-2 cursor-pointer">
                  Dismiss
                </button>
              </div>
            )}
          </div>

          {/* Bar Chart Visualization */}
          <BarChart
            data={graphData}
            unit={graphUnit}
            yAxisLabel={graphMetric}
            height={280}
          />
        </div>

        {/* Right Column (33% width): Overall Recycling Rate Doughnut Card */}
        <div className="lg:col-span-4 flex">
          <OverallRecyclingCard
            recyclingData={recyclingOverview}
            onNavigate={onNavigateTab}
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 7 & 8. RECENT ADMIN ACTIONS and CAMPAIGN PERFORMANCE (SIDE-BY-SIDE)       */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 7. RECENT ADMIN ACTIONS */}
        <div className="p-6 rounded-3xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#DCEBDD]/60 dark:border-[#1E4336] mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-bold font-['Outfit'] text-[#172B22] dark:text-white">
                  Recent Admin Actions
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab?.('audit-logs')}
                className="flex items-center gap-1 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-emerald-400 px-2.5 py-1 rounded-lg border border-[#DCEBDD] dark:border-[#1E4336] hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Actions List */}
            <div className="flex flex-col gap-2.5">
              {recentActions.length === 0 ? (
                <div className="py-8 text-center text-[#728078] text-xs">
                  No recent administrative activity.
                </div>
              ) : (
                recentActions.map((action) => {
                  let icon = <Check className="w-3.5 h-3.5 text-emerald-600" />;
                  if (action.actionType?.includes('CAMPAIGN')) {
                    icon = <Edit3 className="w-3.5 h-3.5 text-teal-600" />;
                  } else if (action.actionType?.includes('POINTS')) {
                    icon = <Award className="w-3.5 h-3.5 text-blue-600" />;
                  } else if (action.actionType?.includes('REPORT')) {
                    icon = <Check className="w-3.5 h-3.5 text-emerald-600" />;
                  }

                  return (
                    <div
                      key={action.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-[#F3F8F0] dark:hover:bg-[#122E23] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-[#E6F8EC] dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
                          {icon}
                        </div>
                        <span className="text-xs font-medium text-[#172B22] dark:text-gray-200 leading-tight">
                          {action.description}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#728078] shrink-0 font-medium">
                        {action.relativeTime}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* 8. CAMPAIGN PERFORMANCE (OVERVIEW SUMMARY) */}
        <div className="p-6 rounded-3xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#DCEBDD]/60 dark:border-[#1E4336] mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-bold font-['Outfit'] text-[#172B22] dark:text-white">
                  Campaign Performance <span className="text-gray-400 font-normal text-xs">(Overview)</span>
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab?.('analytics-campaigns')}
                className="flex items-center gap-1 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-emerald-400 px-2.5 py-1 rounded-lg border border-[#DCEBDD] dark:border-[#1E4336] hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 4 Summary Cards matching Reference Image */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {/* Card 1: Total Campaigns (Purple) */}
              <div className="p-4 rounded-2xl bg-[#FAF5FF] dark:bg-[#28183E] border border-purple-100 dark:border-purple-900/40 flex flex-col items-center justify-center text-center shadow-2xs hover:shadow-xs transition-shadow">
                <div className="w-10 h-10 rounded-full bg-purple-500/15 flex items-center justify-center text-purple-600 dark:text-purple-400 mb-2">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div className="text-2xl font-extrabold font-['Outfit'] text-purple-950 dark:text-purple-200">
                  {campaignSummary?.totalCampaigns || 0}
                </div>
                <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-300 mt-0.5">
                  Total Campaigns
                </span>
              </div>

              {/* Card 2: Upcoming (Cyan/Blue) */}
              <div className="p-4 rounded-2xl bg-[#EFF6FF] dark:bg-[#0E2825] border border-cyan-100 dark:border-cyan-900/40 flex flex-col items-center justify-center text-center shadow-2xs hover:shadow-xs transition-shadow">
                <div className="w-10 h-10 rounded-full bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400 mb-2">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="text-2xl font-extrabold font-['Outfit'] text-sky-950 dark:text-sky-200">
                  {campaignSummary?.upcoming || 0}
                </div>
                <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-300 mt-0.5">
                  Upcoming
                </span>
              </div>

              {/* Card 3: Active (Green) */}
              <div className="p-4 rounded-2xl bg-[#F0FDF4] dark:bg-[#0B2C1C] border border-emerald-100 dark:border-emerald-900/40 flex flex-col items-center justify-center text-center shadow-2xs hover:shadow-xs transition-shadow">
                <div className="w-10 h-10 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-2">
                  <Leaf className="w-5 h-5" />
                </div>
                <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-950 dark:text-emerald-200">
                  {campaignSummary?.active || 0}
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  Active
                </span>
              </div>

              {/* Card 4: Completed (Amber/Orange) */}
              <div className="p-4 rounded-2xl bg-[#FFFBEB] dark:bg-[#342410] border border-amber-100 dark:border-amber-900/40 flex flex-col items-center justify-center text-center shadow-2xs hover:shadow-xs transition-shadow">
                <div className="w-10 h-10 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400 mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="text-2xl font-extrabold font-['Outfit'] text-amber-950 dark:text-amber-200">
                  {campaignSummary?.completed || 0}
                </div>
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 mt-0.5">
                  Completed
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
