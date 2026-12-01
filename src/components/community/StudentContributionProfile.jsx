import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Trophy,
  Leaf,
  CheckCircle2,
  Recycle,
  Trees,
  Bike,
  Zap,
  Users,
  Flag,
  AlertTriangle,
  GitCompare,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BarChart3,
  Clock,
  RotateCcw,
} from 'lucide-react';
import {
  fetchStudentContributionProfileApi,
  compareStudentContributionsApi,
} from '../../services/communityImpact';
import {
  CommunityDoughnutChart,
  ComparisonBarChart,
  ActivityProgressDualChart,
} from './CommunityCharts';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function StudentContributionProfile({
  studentId,
  initialMode = 'profile', // 'profile' | 'compare'
  allStudents = [],
  onSelectStudent,
  onBackToList,
  onBackToLeaderboard,
  isDarkMode = false,
  isStudentUser = true,
}) {
  const [viewMode, setViewMode] = useState(initialMode);
  const [profile, setProfile] = useState(null);
  const [comparisonData, setComparisonData] = useState(null);
  const [granularity, setGranularity] = useState('monthly');
  const [period, setPeriod] = useState('6months');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [error, setError] = useState(null);
  const [compareError, setCompareError] = useState(null);

  const loadProfile = useCallback(async (isSilent = false) => {
    if (!studentId) return;
    if (!isSilent) {
      setLoadingProfile(true);
      setError(null);
    }
    const res = await fetchStudentContributionProfileApi(studentId);
    if (res.success && res.profile) {
      setProfile(res.profile);
      setError(null);
    } else if (!isSilent) {
      setError(res.error || 'Unable to load student contribution profile.');
    }
    setLoadingProfile(false);
  }, [studentId]);

  const loadComparison = useCallback(async (
    targetGranularity = granularity,
    targetPeriod = period,
    isSilent = false
  ) => {
    if (!studentId || !isStudentUser) return;
    if (!isSilent) {
      setLoadingCompare(true);
      setCompareError(null);
    }
    const res = await compareStudentContributionsApi(studentId, {
      granularity: targetGranularity,
      period: targetPeriod,
    });
    if (res.success && res.comparison) {
      setComparisonData(res);
      setCompareError(null);
    } else if (!isSilent) {
      setCompareError(res.error || 'Unable to compare student contributions.');
    }
    setLoadingCompare(false);
  }, [studentId, granularity, period, isStudentUser]);

  useEffect(() => {
    loadProfile();
    if (isStudentUser) {
      loadComparison(granularity, period);
    }
  }, [loadProfile, loadComparison, granularity, period, isStudentUser]);

  // Real-time synchronization on approval, submission, focus, visibility, or periodic poll
  useEffect(() => {
    const refreshBoth = () => {
      loadProfile(true);
      if (isStudentUser) loadComparison(granularity, period, true);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refreshBoth();
    };

    window.addEventListener('focus', refreshBoth);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('ecotrack:data-updated', refreshBoth);
    window.addEventListener('ecotrack:activity-status-changed', refreshBoth);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') refreshBoth();
    }, 15000);

    return () => {
      window.removeEventListener('focus', refreshBoth);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('ecotrack:data-updated', refreshBoth);
      window.removeEventListener('ecotrack:activity-status-changed', refreshBoth);
      clearInterval(intervalId);
    };
  }, [loadProfile, loadComparison, granularity, period, isStudentUser]);

  const handleRangeChange = (nextGranularity, nextPeriod) => {
    setGranularity(nextGranularity);
    setPeriod(nextPeriod);
    loadComparison(nextGranularity, nextPeriod);
  };

  if (loadingProfile && !profile) {
    return (
      <div className="space-y-6">
        <div className={`rounded-3xl border p-8 animate-pulse ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-gray-200'}`}>
          <div className="h-6 w-48 bg-gray-200 dark:bg-gray-800 rounded-lg mb-3" />
          <div className="h-4 w-72 bg-gray-200 dark:bg-gray-800 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`h-28 rounded-3xl border animate-pulse ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-gray-200'}`} />
          ))}
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className={`rounded-3xl border p-10 text-center ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'}`}>
        <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
        <h3 className={`text-lg font-bold font-['Outfit'] mb-2 ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
          {error}
        </h3>
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            type="button"
            onClick={onBackToList}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#16A34A] text-white hover:bg-[#15803D] transition-colors cursor-pointer"
          >
            Back to Community Impact
          </button>
          <button
            type="button"
            onClick={onBackToLeaderboard}
            className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              isDarkMode ? 'border-[#1E4336] text-gray-300' : 'border-gray-200 text-gray-700'
            }`}
          >
            Return to Leaderboard
          </button>
        </div>
      </div>
    );
  }

  const stats = profile?.stats || {};
  const activityHistory = profile?.approvedHistory || [];
  const actComparison = comparisonData?.comparison?.activities;
  const ptsComparison = comparisonData?.comparison?.points;
  const campComparison = comparisonData?.comparison?.campaigns;
  const categoryComparison = comparisonData?.comparison?.categoryComparison || [];
  const overallContribution = comparisonData?.comparison?.overallContribution;
  const progressTimeline = comparisonData?.comparison?.progressTimeline;
  const currentStudent = comparisonData?.currentStudent;
  const selectedStudent = comparisonData?.selectedStudent;

  const categoryCards = [
    {
      label: 'Waste & Recycling',
      count: stats.wasteAndRecyclingCount || 0,
      icon: Recycle,
      accent: 'text-[#0284C7] bg-[#E0F2FE] dark:bg-[#0D2B3D] dark:text-[#38BDF8]',
    },
    {
      label: 'Tree Planting & Biodiversity',
      count: stats.treePlantingCount || 0,
      icon: Trees,
      accent: 'text-[#16A34A] bg-[#EAF8EC] dark:bg-[#153A2A] dark:text-[#4ADE80]',
    },
    {
      label: 'Sustainable Transport',
      count: stats.sustainableTransportCount || 0,
      icon: Bike,
      accent: 'text-[#10B981] bg-[#ECFDF5] dark:bg-[#11382B] dark:text-[#34D399]',
    },
    {
      label: 'Energy & Water Conservation',
      count: stats.energyAndWaterCount || 0,
      icon: Zap,
      accent: 'text-[#D97706] bg-[#FEF3C7] dark:bg-[#3A2E12] dark:text-[#FBBF24]',
    },
    {
      label: 'Community & Awareness',
      count: stats.communityAndAwarenessCount || 0,
      icon: Users,
      accent: 'text-[#7E22CE] bg-[#F3E8FF] dark:bg-[#2C1844] dark:text-[#C084FC]',
    },
  ];

  const renderWinnerPill = (winner, labelYou = 'You Lead', labelThem = `${profile?.fullName?.split(' ')[0] || 'Student'} Leads`) => {
    if (winner === 'current') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <ArrowUpRight className="w-3 h-3" />
          {labelYou}
        </span>
      );
    }
    if (winner === 'selected') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
          <ArrowDownRight className="w-3 h-3" />
          {labelThem}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
        <Minus className="w-3 h-3" />
        Tied
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation & Profile Banner */}
      <div
        className={`rounded-3xl border p-6 sm:p-7 shadow-xs transition-colors ${
          isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToList}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                isDarkMode
                  ? 'bg-[#0D231C] border-[#1E4336] text-gray-200 hover:bg-[#153A2A]'
                  : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Students</span>
            </button>

            <button
              type="button"
              onClick={onBackToLeaderboard}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isDarkMode
                  ? 'bg-[#0D231C] border-[#1E4336] text-gray-400 hover:text-white'
                  : 'bg-white border-gray-200 text-gray-500 hover:text-gray-800'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Back to Leaderboard</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {allStudents.length > 1 && (
              <select
                value={String(studentId)}
                onChange={(e) => onSelectStudent?.(Number(e.target.value), viewMode)}
                aria-label="Switch selected student"
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer outline-hidden ${
                  isDarkMode
                    ? 'bg-[#0D231C] border-[#1E4336] text-gray-200'
                    : 'bg-gray-50 border-gray-200 text-gray-700'
                }`}
              >
                {allStudents.map((s) => (
                  <option key={s.userId} value={String(s.userId)}>
                    {s.fullName} ({s.department})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                loadProfile(false);
                if (isStudentUser) loadComparison(granularity, period, false);
              }}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isDarkMode
                  ? 'bg-[#153A2A] border-[#235841] text-gray-300 hover:text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
              title="Refresh contribution profile"
              aria-label="Refresh contribution profile"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loadingProfile || loadingCompare ? 'animate-spin text-[#16A34A]' : ''}`} />
            </button>
          </div>
        </div>

        {/* Profile Identity Row + Sub-view Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#0D9488] text-white flex items-center justify-center font-black text-lg font-['Outfit'] shrink-0 shadow-xs">
              {getInitials(profile?.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={`text-xl sm:text-2xl font-extrabold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                  {profile?.fullName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    isDarkMode
                      ? 'bg-[#153A2A] text-[#4ADE80] border-[#235841]'
                      : 'bg-[#EAF8EC] text-[#16A34A] border-[#C6EED0]'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Verified Contributor</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
                {profile?.department} {profile?.college ? `• ${profile.college}` : ''}
              </p>
            </div>
          </div>

          {isStudentUser && (
            <div className="flex items-center gap-1.5 bg-gray-100/80 dark:bg-[#0D231C] p-1 rounded-2xl border border-gray-200/60 dark:border-[#1E4336] self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('profile')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'profile'
                    ? (isDarkMode ? 'bg-[#16A34A] text-white shadow-xs' : 'bg-white text-[#0F392B] shadow-xs')
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Contribution Profile</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('compare')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'compare'
                    ? (isDarkMode ? 'bg-[#16A34A] text-white shadow-xs' : 'bg-white text-[#0F392B] shadow-xs')
                    : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                }`}
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Compare With You</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* PROFILE OVERVIEW MODE */}
      {viewMode === 'profile' && (
        <>
          {/* Quick Comparison Callout Banner */}
          {isStudentUser && actComparison && (
            <div
              className={`rounded-3xl border p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-colors ${
                isDarkMode
                  ? 'bg-[#153A2A]/50 border-[#235841]'
                  : 'bg-[#F0FDF4] border-[#BBF7D0]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                  <GitCompare className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A] dark:text-[#4ADE80] block">
                    Comparison Summary
                  </span>
                  <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                    {actComparison.headline}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('compare')}
                className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                View Graphical Comparison
              </button>
            </div>
          )}

          {/* Top Highlight KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`rounded-3xl border p-5 shadow-xs ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400 font-medium">Total Approved Activities</span>
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
              </div>
              <div className={`text-2xl font-black font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                {stats.totalApprovedActivities || 0}
              </div>
              <span className="text-[11px] text-gray-400">Verified campus contributions</span>
            </div>

            <div className={`rounded-3xl border p-5 shadow-xs ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400 font-medium">Total Eco Points</span>
                <Leaf className="w-4 h-4 text-[#16A34A] fill-current" />
              </div>
              <div className="text-2xl font-black font-['Outfit'] text-[#16A34A] dark:text-[#4ADE80]">
                {Number(stats.totalEcoPoints || 0).toLocaleString('en-IN')} pts
              </div>
              <span className="text-[11px] text-gray-400">
                {Number(stats.approvedActivityPoints || 0).toLocaleString('en-IN')} pts from approved activities
              </span>
            </div>

            <div className={`rounded-3xl border p-5 shadow-xs ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400 font-medium">Campaigns Participated</span>
                <Flag className="w-4 h-4 text-[#0284C7]" />
              </div>
              <div className={`text-2xl font-black font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                {stats.campaignsParticipated || 0}
              </div>
              <span className="text-[11px] text-gray-400">Active & completed campus drives</span>
            </div>

            <div className={`rounded-3xl border p-5 shadow-xs ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400 font-medium">Environmental Issues Reported</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <div className={`text-2xl font-black font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                {stats.environmentalIssuesReported || 0}
              </div>
              <span className="text-[11px] text-gray-400">Separate from activities • 0 Eco Points</span>
            </div>
          </div>

          {/* 5 Category-wise Activity Counts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categoryCards.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.label}
                  className={`rounded-2xl border p-4 flex items-center gap-3 ${
                    isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${c.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-gray-400 font-medium block truncate" title={c.label}>
                      {c.label}
                    </span>
                    <span className={`text-lg font-black font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                      {c.count}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 2 Interactive Doughnut Charts: Activity Distribution & Waste Segregation Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CommunityDoughnutChart
              title="Activity Distribution"
              subtitle={`Approved activity breakdown for ${profile?.fullName}`}
              items={profile?.activityDistribution || []}
              totalValue={stats.totalApprovedActivities || 0}
              totalUnit="activities"
              centerLabel="Total Approved"
              emptyMessage="No approved activities yet"
              emptySubtext="Pending and rejected submissions are excluded from verified community statistics."
              emptyIcon={CheckCircle2}
              isDarkMode={isDarkMode}
              formatValue={(v) => Number(v || 0).toLocaleString('en-IN')}
              footerNote="5 EcoTrack sustainability categories (Approved only)"
            />

            <CommunityDoughnutChart
              title="Waste Segregation Distribution"
              subtitle="Deduplicated approved waste quantities (Plastic, Glass, Paper, Metal, E-waste)"
              items={profile?.wasteSegregation || []}
              totalValue={profile?.totalApprovedWasteKg || 0}
              totalUnit="kg"
              centerLabel="Total Waste"
              emptyMessage="No approved waste segregation records"
              emptySubtext="This student does not have verified kilogram-based waste segregation activities yet."
              emptyIcon={Recycle}
              isDarkMode={isDarkMode}
              formatValue={(v) => Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              footerNote="Deduplicated across collection, segregation & recycling stages"
            />
          </div>

          {/* Verified Activity History (Approved Only) */}
          <div
            className={`rounded-3xl border p-6 shadow-xs transition-colors ${
              isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h3 className={`text-base sm:text-lg font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                  Verified Activity History
                </h3>
                <span className="text-xs text-gray-400">
                  Approved sustainability actions only (pending and rejected records are hidden)
                </span>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-auto ${
                  isDarkMode
                    ? 'bg-[#153A2A] text-[#4ADE80] border-[#235841]'
                    : 'bg-[#EAF8EC] text-[#16A34A] border-[#C6EED0]'
                }`}
              >
                {activityHistory.length} Approved Record{activityHistory.length !== 1 ? 's' : ''}
              </span>
            </div>

            {activityHistory.length === 0 ? (
              <div className="py-10 text-center">
                <Clock className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <p className={`text-sm font-semibold ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                  No approved activities recorded yet
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Verified activities will appear here once approved by campus administrators.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                        isDarkMode ? 'border-[#1B4335] text-gray-400' : 'border-gray-200 text-gray-500'
                      }`}
                    >
                      <th className="py-3 px-4">Activity Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Submission Date</th>
                      <th className="py-3 px-4">Quantity & Unit</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Eco Points</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y text-xs sm:text-sm ${isDarkMode ? 'divide-[#1B4335]' : 'divide-gray-100'}`}>
                    {activityHistory.map((act) => (
                      <tr
                        key={act.activityId}
                        className={isDarkMode ? 'hover:bg-[#153A2A]/40' : 'hover:bg-gray-50/70'}
                      >
                        <td className="py-3.5 px-4 font-bold">
                          <span className={isDarkMode ? 'text-white' : 'text-gray-900'}>
                            {act.activityName}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-400 text-xs">{act.categoryName}</td>
                        <td className="py-3.5 px-4 text-gray-400 text-xs">{act.submissionDate || '—'}</td>
                        <td className="py-3.5 px-4 text-xs font-medium text-gray-500 dark:text-gray-300">
                          {act.quantity ? `${act.quantity}${act.unit ? ` ${act.unit}` : ''}` : '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              isDarkMode
                                ? 'bg-[#153A2A] text-[#4ADE80] border-[#235841]'
                                : 'bg-[#EAF8EC] text-[#16A34A] border-[#C6EED0]'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{act.status}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-[#16A34A] dark:text-[#4ADE80]">
                          +{act.pointsAwarded}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* COMPARISON MODE */}
      {viewMode === 'compare' && (
        <>
          {compareError ? (
            <div className={`rounded-3xl border p-8 text-center ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'}`}>
              <p className="text-sm font-semibold text-amber-500">{compareError}</p>
            </div>
          ) : !comparisonData ? (
            <div className={`rounded-3xl border p-12 text-center animate-pulse ${isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'}`}>
              <p className="text-sm text-gray-400">Calculating student contribution comparison...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Headline Comparison Banner */}
              <div
                className={`rounded-3xl border p-6 sm:p-7 shadow-xs ${
                  isDarkMode
                    ? 'bg-gradient-to-r from-[#122E23] to-[#153A2A] border-[#235841]'
                    : 'bg-gradient-to-r from-[#F0FDF4] to-[#ECFDF5] border-[#BBF7D0]'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#16A34A] dark:text-[#4ADE80] mb-1.5">
                      <GitCompare className="w-3.5 h-3.5" />
                      Verified Activity Comparison
                    </span>
                    <h3 className={`text-xl sm:text-2xl font-extrabold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                      {actComparison?.headline}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-400 mt-1">
                      Comparing <strong>You ({currentStudent?.fullName})</strong> vs{' '}
                      <strong>{selectedStudent?.fullName}</strong> using approved database records.
                    </p>
                  </div>

                  {actComparison?.shortBadge && (
                    <span
                      className={`px-4 py-2 rounded-2xl text-sm font-black border shrink-0 self-start md:self-auto ${
                        actComparison.winner === 'selected'
                          ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30'
                          : actComparison.winner === 'current'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-gray-500/15 text-gray-500 border-gray-500/30'
                      }`}
                    >
                      {actComparison.shortBadge}
                    </span>
                  )}
                </div>
              </div>

              {/* 3 Side-by-Side Metric Comparison Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  {
                    title: 'Total Approved Activities',
                    comp: actComparison,
                    unit: 'activities',
                  },
                  {
                    title: 'Verified Eco Points',
                    comp: ptsComparison,
                    unit: 'pts',
                  },
                  {
                    title: 'Campaigns Participated',
                    comp: campComparison,
                    unit: 'campaigns',
                  },
                ].map((metric) => {
                  const c = metric.comp || {};
                  const maxVal = Math.max(c.currentValue || 0, c.selectedValue || 0, 1);
                  const curPctBar = Math.round(((c.currentValue || 0) / maxVal) * 100);
                  const selPctBar = Math.round(((c.selectedValue || 0) / maxVal) * 100);

                  return (
                    <div
                      key={metric.title}
                      className={`rounded-3xl border p-5 shadow-xs space-y-4 ${
                        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-sm font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                          {metric.title}
                        </span>
                        {renderWinnerPill(c.winner)}
                      </div>

                      <div className="space-y-3 text-xs">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="font-semibold text-gray-400">You</span>
                            <span className="font-extrabold text-[#16A34A] dark:text-[#4ADE80]">
                              {Number(c.currentValue || 0).toLocaleString('en-IN')} {metric.unit}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-[#0D231C] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#16A34A] transition-all duration-500"
                              style={{ width: `${curPctBar}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="font-semibold text-gray-400 truncate max-w-[140px]">
                              {selectedStudent?.fullName}
                            </span>
                            <span className="font-extrabold text-[#0284C7] dark:text-[#38BDF8]">
                              {Number(c.selectedValue || 0).toLocaleString('en-IN')} {metric.unit}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-[#0D231C] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0284C7] transition-all duration-500"
                              style={{ width: `${selPctBar}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className={`pt-2.5 border-t text-[11px] text-gray-400 ${isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'}`}>
                        {c.headline}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* A & B Graphical Comparisons Side-by-Side on Desktop, Stacked on Mobile */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ComparisonBarChart
                  data={categoryComparison}
                  currentLabel="You"
                  selectedLabel={selectedStudent?.fullName || 'Selected Student'}
                  isDarkMode={isDarkMode}
                />

                <CommunityDoughnutChart
                  title="Overall Contribution Share"
                  subtitle="Combined distribution of both students' approved activities"
                  items={[
                    {
                      name: 'You',
                      value: overallContribution?.currentCount || 0,
                      percentage: overallContribution?.currentSharePct || 0,
                      color: '#16A34A',
                      unit: 'activities',
                    },
                    {
                      name: selectedStudent?.fullName || 'Selected Student',
                      value: overallContribution?.selectedCount || 0,
                      percentage: overallContribution?.selectedSharePct || 0,
                      color: '#0284C7',
                      unit: 'activities',
                    },
                  ]}
                  totalValue={overallContribution?.totalCombined || 0}
                  totalUnit="activities"
                  centerLabel="Combined"
                  emptyMessage="Both students have 0 approved activities"
                  emptySubtext="Once approved activities are logged by either student, the overall contribution split will appear here."
                  emptyIcon={GitCompare}
                  isDarkMode={isDarkMode}
                  formatValue={(v) => Number(v || 0).toLocaleString('en-IN')}
                  footerNote="Share of combined verified sustainability actions"
                />
              </div>

              {/* C. Activity Progress Dual-Line Chart (Weekly or Monthly) */}
              <ActivityProgressDualChart
                timeline={progressTimeline}
                granularity={granularity}
                period={period}
                onChangeRange={handleRangeChange}
                currentLabel="You"
                selectedLabel={selectedStudent?.fullName || 'Selected Student'}
                loading={loadingCompare}
                isDarkMode={isDarkMode}
              />

              {/* Category-wise Comparison Table */}
              <div
                className={`rounded-3xl border p-6 shadow-xs ${
                  isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
                }`}
              >
                <h3 className={`text-base sm:text-lg font-bold font-['Outfit'] mb-4 ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                  Category-Wise Comparison Breakdown
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr
                        className={`border-b text-[11px] font-bold uppercase tracking-wider ${
                          isDarkMode ? 'border-[#1B4335] text-gray-400' : 'border-gray-200 text-gray-500'
                        }`}
                      >
                        <th className="py-3 px-4">EcoTrack Category</th>
                        <th className="py-3 px-4 text-center">You</th>
                        <th className="py-3 px-4 text-center">{selectedStudent?.fullName}</th>
                        <th className="py-3 px-4 text-right">Standing</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y text-xs sm:text-sm ${isDarkMode ? 'divide-[#1B4335]' : 'divide-gray-100'}`}>
                      {categoryComparison.map((cat) => (
                        <tr key={cat.categoryId} className={isDarkMode ? 'hover:bg-[#153A2A]/40' : 'hover:bg-gray-50/70'}>
                          <td className="py-3 px-4 font-semibold flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                            <span className={isDarkMode ? 'text-white' : 'text-gray-800'}>{cat.category}</span>
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[#16A34A] dark:text-[#4ADE80]">
                            {cat.currentCount}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-[#0284C7] dark:text-[#38BDF8]">
                            {cat.selectedCount}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {renderWinnerPill(cat.winner)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
