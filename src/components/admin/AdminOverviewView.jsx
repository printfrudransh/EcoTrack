import React, { useState, useEffect } from 'react';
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
  Bell,
  ChevronDown,
  Check,
  Edit3,
  Award,
  AlertTriangle,
  LogOut,
  User as UserIcon,
  ShieldCheck,
} from 'lucide-react';
import BarChart from './charts/BarChart';
import {
  fetchAdminOverviewApi,
  fetchEnvironmentalImpactApi,
  fetchRecentAdminActionsApi,
  fetchCampaignSummaryApi,
} from '../../services/admin';

export default function AdminOverviewView({
  user,
  onNavigateTab,
  onLogout,
  isDarkMode = false,
}) {
  // Time period & Date states for header controls
  const [period, setPeriod] = useState('Monthly'); // 'Daily' | 'Monthly' | 'Yearly'
  const [selectedMonth, setSelectedMonth] = useState('11'); // 1-12
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedDate, setSelectedDate] = useState('2026-11-01');

  // Overview KPI states
  const [statsData, setStatsData] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Main Graph states
  const [graphMetric, setGraphMetric] = useState('Waste Recycled');
  const [graphPeriod, setGraphPeriod] = useState('Monthly');
  const [graphData, setGraphData] = useState([]);
  const [graphUnit, setGraphUnit] = useState('kg');
  const [graphLoading, setGraphLoading] = useState(true);

  // Recent Admin Actions & Campaign Summary states
  const [recentActions, setRecentActions] = useState([]);
  const [campaignSummary, setCampaignSummary] = useState(null);

  // UI States
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [infoTooltip, setInfoTooltip] = useState(false);

  // 1. Load Overview KPIs
  const loadOverviewStats = async () => {
    setStatsLoading(true);
    try {
      const res = await fetchAdminOverviewApi({
        period,
        month: selectedMonth,
        year: selectedYear,
        date: selectedDate,
      });
      if (res.success && res.stats) {
        setStatsData(res.stats);
      }
    } catch (err) {
      console.error('Failed to load overview KPIs:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  // 2. Load Environmental Impact Graph
  const loadEnvironmentalImpact = async () => {
    setGraphLoading(true);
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
    } finally {
      setGraphLoading(false);
    }
  };

  // 3. Load Recent Actions and Campaign Summary
  const loadRecentAndCampaigns = async () => {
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
  };

  useEffect(() => {
    loadOverviewStats();
  }, [period, selectedMonth, selectedYear, selectedDate]);

  useEffect(() => {
    loadEnvironmentalImpact();
  }, [graphMetric, graphPeriod, selectedYear, selectedMonth, selectedDate]);

  useEffect(() => {
    loadRecentAndCampaigns();
  }, []);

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
      {/* 4.1 Header: Admin Dashboard – Overview */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white tracking-tight">
            Admin Dashboard – Overview
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Monitor, analyze and manage campus sustainability activities
          </p>
        </div>

        {/* Header Right Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Time-period selector: Daily / Monthly / Yearly */}
          <div className="relative">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="appearance-none pl-3.5 pr-8 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] text-gray-800 dark:text-gray-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none"
            >
              <option value="Daily">Daily</option>
              <option value="Monthly">Monthly</option>
              <option value="Yearly">Yearly</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" />
          </div>

          {/* Date / Month / Year selector adapted to period */}
          {period === 'Daily' ? (
            <div className="relative flex items-center">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="pl-3.5 pr-3 py-2 rounded-xl text-xs font-medium border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] text-gray-800 dark:text-gray-200 shadow-xs cursor-pointer focus:outline-none"
              />
            </div>
          ) : period === 'Yearly' ? (
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="appearance-none pl-3.5 pr-8 py-2 rounded-xl text-xs font-semibold border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] text-gray-800 dark:text-gray-200 shadow-xs cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none"
              >
                <option value="2027">2027</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400" />
            </div>
          ) : (
            // Monthly: Select Month & Year
            <div className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs text-xs">
              <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-none"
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
                className="bg-transparent font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-none"
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2027">2027</option>
              </select>
            </div>
          )}

          {/* Notifications Icon with Red Dot */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#122E23] transition-colors shadow-xs cursor-pointer relative"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-2 right-2 ring-2 ring-white dark:ring-[#0B231B]" />
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-72 p-3 rounded-2xl border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xl z-50 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-[#1E4336]">
                  <span className="font-bold text-gray-900 dark:text-white">Recent Notifications</span>
                  <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold">Live System</span>
                </div>
                <div className="flex flex-col gap-2 mt-2">
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
                    <p className="font-semibold">New Activity Submitted</p>
                    <p className="text-[10px] opacity-80">Student submitted plastic recycling evidence for verification.</p>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300">
                    <p className="font-semibold">Environmental Report Pending</p>
                    <p className="text-[10px] opacity-80">Water leakage report observed near Science Quad.</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Administrator Profile Chip */}
          <div className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xs hover:border-emerald-500 transition-colors cursor-pointer text-left"
            >
              {/* Green circular avatar */}
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0 font-bold shadow-xs">
                <UserIcon className="w-4 h-4" />
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-xs font-bold text-gray-900 dark:text-white truncate max-w-[120px]">
                  {user?.name || user?.fullName || 'Administrator'}
                </div>
                <div className="text-[10px] text-gray-400 truncate max-w-[120px]">
                  {user?.email || 'admin@ecotrack.com'}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
            </button>

            {/* Profile Dropdown Menu */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 p-2 rounded-2xl border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xl z-50 text-xs">
                <div className="px-3 py-2 border-b border-gray-100 dark:border-[#1E4336] mb-1">
                  <span className="font-bold text-gray-900 dark:text-white block">
                    {user?.name || 'Administrator'}
                  </span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider">
                    Institutional Admin
                  </span>
                </div>
                <button
                  onClick={() => { setShowProfileMenu(false); onNavigateTab?.('audit-logs'); }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-gray-50 dark:hover:bg-[#122E23] text-gray-700 dark:text-gray-300 flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>Security & Audit Logs</span>
                </button>
                <button
                  onClick={() => { setShowProfileMenu(false); onLogout?.(); }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 flex items-center gap-2 cursor-pointer mt-1"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 5. OVERVIEW STATISTIC CARDS (Two rows of four) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* ROW 1: Card 1 - Total Students */}
        <div
          onClick={() => onNavigateTab?.('users')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Total Students</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.totalStudents?.value?.toLocaleString() || 0}
              </div>
            </div>
          </div>
          {stats.totalStudents?.trend && (
            <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>↑</span>
              <span>{stats.totalStudents.trend.label}</span>
            </div>
          )}
        </div>

        {/* ROW 1: Card 2 - Total Activities */}
        <div
          onClick={() => onNavigateTab?.('activities')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 shrink-0">
              <Leaf className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Total Activities</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.totalActivities?.value?.toLocaleString() || 0}
              </div>
            </div>
          </div>
          {stats.totalActivities?.trend && (
            <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>↑</span>
              <span>{stats.totalActivities.trend.label}</span>
            </div>
          )}
        </div>

        {/* ROW 1: Card 3 - Pending */}
        <div
          onClick={() => onNavigateTab?.('activities')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-amber-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-amber-500 shrink-0">
              <Hourglass className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Pending</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.pendingActivities?.value?.toLocaleString() || 0}
              </div>
            </div>
          </div>
          <span className="mt-3 text-[11px] font-medium text-amber-600 dark:text-amber-400">
            Awaiting administrator verification
          </span>
        </div>

        {/* ROW 1: Card 4 - Approved Activities */}
        <div
          onClick={() => onNavigateTab?.('activities')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Approved Activities</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.approvedActivities?.value?.toLocaleString() || 0}
              </div>
            </div>
          </div>
          {stats.approvedActivities?.trend && (
            <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>↑</span>
              <span>{stats.approvedActivities.trend.label}</span>
            </div>
          )}
        </div>

        {/* ROW 2: Card 5 - Waste Recycled (kg) */}
        <div
          onClick={() => onNavigateTab?.('analytics-waste')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 shrink-0">
              <Recycle className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Waste Recycled</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.wasteRecycled?.value?.toLocaleString() || 0} kg
              </div>
            </div>
          </div>
          {stats.wasteRecycled?.trend ? (
            <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>↑</span>
              <span>{stats.wasteRecycled.trend.label}</span>
            </div>
          ) : (
            <span className="mt-3 text-[11px] text-gray-400">Verified campus recycling</span>
          )}
        </div>

        {/* ROW 2: Card 6 - Trees Planted */}
        <div
          onClick={() => onNavigateTab?.('analytics-categories')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-emerald-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 shrink-0">
              <Trees className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Trees Planted</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.treesPlanted?.value?.toLocaleString() || 0}
              </div>
            </div>
          </div>
          {stats.treesPlanted?.trend ? (
            <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>↑</span>
              <span>{stats.treesPlanted.trend.label}</span>
            </div>
          ) : (
            <span className="mt-3 text-[11px] text-gray-400">Verified native trees</span>
          )}
        </div>

        {/* ROW 2: Card 7 - Water Conserved (L) */}
        <div
          onClick={() => onNavigateTab?.('analytics-water-energy')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-blue-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-950/50 flex items-center justify-center text-blue-500 shrink-0">
              <Droplet className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Water Conserved</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.waterConserved?.value?.toLocaleString() || 0} L
              </div>
            </div>
          </div>
          {stats.waterConserved?.trend ? (
            <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>↑</span>
              <span>{stats.waterConserved.trend.label}</span>
            </div>
          ) : (
            <span className="mt-3 text-[11px] text-gray-400">Verified conservation</span>
          )}
        </div>

        {/* ROW 2: Card 8 - Energy Saved (kWh) */}
        <div
          onClick={() => onNavigateTab?.('analytics-water-energy')}
          className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-xs hover:shadow-md hover:border-amber-400 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center text-amber-500 shrink-0">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Energy Saved</span>
              <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-0.5">
                {stats.energySaved?.value?.toLocaleString() || 0} kWh
              </div>
            </div>
          </div>
          {stats.energySaved?.trend ? (
            <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <span>↑</span>
              <span>{stats.energySaved.trend.label}</span>
            </div>
          ) : (
            <span className="mt-3 text-[11px] text-gray-400">Verified electricity savings</span>
          )}
        </div>
      </div>

      {/* 6. MAIN OVERVIEW GRAPH: Environmental Impact Over Time */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-sm">
        {/* Graph Header and Selectors */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold font-['Outfit'] text-gray-900 dark:text-white">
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
                className="appearance-none pl-3.5 pr-8 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none"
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
                className="appearance-none pl-3.5 pr-8 py-1.5 rounded-xl text-xs font-semibold border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 cursor-pointer hover:border-emerald-500 transition-colors focus:outline-none"
              >
                <option value="Daily">Daily</option>
                <option value="Monthly">Monthly</option>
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

        {/* Bar Chart Visualization */}
        <BarChart
          data={graphData}
          unit={graphUnit}
          yAxisLabel={graphMetric}
          height={290}
        />
      </div>

      {/* 7 & 8. RECENT ADMIN ACTIONS and CAMPAIGN PERFORMANCE (SIDE-BY-SIDE) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 7. RECENT ADMIN ACTIONS */}
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-[#1E4336] mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white">
                  Recent Admin Actions
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab?.('audit-logs')}
                className="flex items-center gap-1 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-emerald-400 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-[#1E4336] hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Actions List */}
            <div className="flex flex-col gap-3">
              {recentActions.length === 0 ? (
                <div className="py-8 text-center text-gray-400 text-xs">
                  No administrative actions logged recently.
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
                      className="flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-[#122E23] transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center shrink-0">
                          {icon}
                        </div>
                        <span className="text-xs font-medium text-gray-800 dark:text-gray-200 leading-tight">
                          {action.description}
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-400 shrink-0 font-medium">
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
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200/80 dark:border-[#1E4336] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-[#1E4336] mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                <h3 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white">
                  Campaign Performance <span className="text-gray-400 font-normal text-xs">(Overview)</span>
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab?.('analytics-campaigns')}
                className="flex items-center gap-1 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-emerald-400 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-[#1E4336] hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 4 Summary Cards matching Reference Image */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              {/* Card 1: Total Campaigns (Purple) */}
              <div className="p-4 rounded-2xl bg-[#FAF5FF] dark:bg-[#28183E] border border-purple-100 dark:border-purple-900/40 flex flex-col items-center justify-center text-center">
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
              <div className="p-4 rounded-2xl bg-[#F0FDF4]/60 dark:bg-[#0E2825] border border-cyan-100 dark:border-cyan-900/40 flex flex-col items-center justify-center text-center">
                <div className="w-10 h-10 rounded-full bg-cyan-500/15 flex items-center justify-center text-cyan-600 dark:text-cyan-400 mb-2">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="text-2xl font-extrabold font-['Outfit'] text-cyan-950 dark:text-cyan-200">
                  {campaignSummary?.upcoming || 0}
                </div>
                <span className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 mt-0.5">
                  Upcoming
                </span>
              </div>

              {/* Card 3: Active (Green) */}
              <div className="p-4 rounded-2xl bg-[#F0FDF4] dark:bg-[#0B2C1C] border border-emerald-100 dark:border-emerald-900/40 flex flex-col items-center justify-center text-center">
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
              <div className="p-4 rounded-2xl bg-[#FFFBEB] dark:bg-[#342410] border border-amber-100 dark:border-amber-900/40 flex flex-col items-center justify-center text-center">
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
