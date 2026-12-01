import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Leaf,
  ArrowRight,
  MoreVertical,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Bus,
  Recycle,
  Zap,
  Users,
  BarChart2,
  Trophy,
  Image as ImageIcon,
  ArrowUpDown,
  X,
  RotateCcw
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  getStoredActivities,
  calculateActivitiesCO2
} from '../data/activitiesData';
import { getStoredReports } from '../data/reportsData';
import { getJoinedCampaigns } from '../data/campaignsData';
import { fetchMyActivitiesApi, fetchStudentDashboardSummaryApi } from '../services/activities';
import { fetchMyReportsApi } from '../services/reports';
import { fetchMyCampaignsApi } from '../services/campaigns';
import campusHeaderImg from '../assets/campus-header.jpg';
import CategoryActivityPicker from './CategoryActivityPicker';
import ActivityFormPanel from './ActivityFormPanel';
import { resolveMediaUrl } from '../config/api';

function normalizeActivity(act) {
  const quantityStr = act.quantity !== null && act.quantity !== undefined && act.quantity !== ''
    ? (act.unit && !String(act.quantity).includes(act.unit) ? `${act.quantity} ${act.unit}` : `${act.quantity}`)
    : (act.quantity || '—');

  const rawDate = act.activity_date || act.date || '';
  let formattedDate = rawDate;
  if (rawDate && typeof rawDate === 'string' && rawDate.includes('T')) {
    formattedDate = rawDate.slice(0, 10);
  }

  const pointsVal = act.points_awarded !== undefined && act.points_awarded !== null
    ? act.points_awarded
    : (act.points ? parseInt(String(act.points).replace(/[^\d]/g, ''), 10) || 0 : 0);

  return {
    id: act.activity_id || act.id,
    activity_id: act.activity_id || act.id,
    activityName: act.activity_name || act.activityName,
    categoryName: act.category_name || act.categoryName,
    categoryId: act.category_id || act.categoryId,
    date: formattedDate,
    activityDate: formattedDate,
    quantity: quantityStr,
    unit: act.unit || '',
    statement: act.statement || act.description || '',
    location: act.location || 'Campus',
    photoUrl: resolveMediaUrl(act.photo_url || act.photoUrl || null),
    status: act.status || 'Pending',
    points: pointsVal > 0 ? `+${pointsVal}` : (act.status === 'Approved' ? `+${pointsVal}` : '—'),
    pointsAwarded: pointsVal,
    adminNote: act.admin_note || act.adminNote || '',
    rejectionReason: act.rejection_reason || '',
    createdAt: act.created_at || null,
  };
}

export default function TrackActivitiesDashboard({ user, onToast, isDarkMode = false }) {
  const [categories] = useState(ACTIVITY_CATEGORIES);
  const [activitiesList, setActivitiesList] = useState([]);
  const [userReports, setUserReports] = useState([]);
  const [userCampaigns, setUserCampaigns] = useState([]);
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  // Interaction State
  const [selectedCategoryForPicker, setSelectedCategoryForPicker] = useState(null);
  const [activeFormCategory, setActiveFormCategory] = useState(null);
  const [activeFormActivity, setActiveFormActivity] = useState(null);
  const [showViewAllModal, setShowViewAllModal] = useState(false);
  const [activeFilterStatus, setActiveFilterStatus] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [selectedEvidenceUrl, setSelectedEvidenceUrl] = useState(null);

  const loadActivitiesAndReports = async (isBackground = false) => {
    if (!isBackground) {
      setLoading(true);
      setFetchError(null);
    }
    try {
      const [actsRes, repsRes, campsRes, summaryRes] = await Promise.all([
        fetchMyActivitiesApi(),
        fetchMyReportsApi(),
        fetchMyCampaignsApi(),
        fetchStudentDashboardSummaryApi(),
      ]);

      const rawActs = actsRes?.success && Array.isArray(actsRes.activities)
        ? actsRes.activities
        : (Array.isArray(actsRes) ? actsRes : null);

      if (rawActs) {
        setActivitiesList(rawActs.map(normalizeActivity));
      } else if (!isBackground) {
        setFetchError('Unable to load your activity information. Please try again.');
      }

      const rawReps = repsRes?.success && Array.isArray(repsRes.reports)
        ? repsRes.reports
        : (Array.isArray(repsRes) ? repsRes : null);
      if (rawReps) {
        setUserReports(rawReps);
      }

      if (campsRes?.success && Array.isArray(campsRes.campaigns)) {
        setUserCampaigns(campsRes.campaigns);
      }

      if (summaryRes?.success && summaryRes.summary) {
        setDashboardSummary(summaryRes.summary);
      }
    } catch (err) {
      console.error('[TrackActivitiesDashboard] load error:', err);
      if (!isBackground) {
        setFetchError('Unable to load your activity information. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivitiesAndReports();

    const handleFocus = () => loadActivitiesAndReports(true);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadActivitiesAndReports(true);
      }
    };
    const handleDataUpdated = () => loadActivitiesAndReports(true);

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('ecotrack:data-updated', handleDataUpdated);
    window.addEventListener('ecotrack:activity-status-changed', handleDataUpdated);

    // Periodic refresh every 15s so admin approvals reflect in real-time
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadActivitiesAndReports(true);
      }
    }, 15000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('ecotrack:data-updated', handleDataUpdated);
      window.removeEventListener('ecotrack:activity-status-changed', handleDataUpdated);
      clearInterval(interval);
    };
  }, [user]);

  // Calculate dynamic stats strictly from user's records (zero for new users)
  const totalActivitiesCount = dashboardSummary?.totalActivities !== undefined
    ? dashboardSummary.totalActivities
    : activitiesList.length;
  const approvedActivitiesCount = dashboardSummary?.approvedActivities !== undefined
    ? dashboardSummary.approvedActivities
    : activitiesList.filter((a) => a.status === 'Approved').length;
  const pendingActivitiesCount = dashboardSummary?.pendingActivities !== undefined
    ? dashboardSummary.pendingActivities
    : activitiesList.filter((a) => a.status === 'Pending').length;
  const rejectedActivitiesCount = dashboardSummary?.rejectedActivities !== undefined
    ? dashboardSummary.rejectedActivities
    : activitiesList.filter((a) => a.status === 'Rejected').length;
  const totalEcoPoints = dashboardSummary?.totalEcoPoints !== undefined
    ? dashboardSummary.totalEcoPoints
    : activitiesList
        .filter((a) => a.status === 'Approved')
        .reduce((acc, curr) => {
          const pts = curr.pointsAwarded || parseInt((curr.points || '').replace('+', '').replace('—', '0'), 10);
          return acc + (isNaN(pts) ? 0 : pts);
        }, 0);
  const co2ImpactRecorded = dashboardSummary?.co2ImpactRecorded !== undefined
    ? dashboardSummary.co2ImpactRecorded
    : calculateActivitiesCO2(activitiesList);
  const campaignsJoinedCount = dashboardSummary?.campaignsJoined !== undefined
    ? dashboardSummary.campaignsJoined
    : userCampaigns.filter((c) => c.participationStatus === 'Active').length;
  const issuesReportedCount = dashboardSummary?.issuesReported !== undefined
    ? dashboardSummary.issuesReported
    : userReports.length;
  const resolvedReportsCount = dashboardSummary?.resolvedReports !== undefined
    ? dashboardSummary.resolvedReports
    : userReports.filter((r) => r.status === 'Resolved').length;
  const leaderboardPoints = totalEcoPoints;
  const campusRank = dashboardSummary?.campusRank || 'Not ranked';

  // Step 1: User clicks a category card -> opens category picker
  const handleCategoryCardClick = (cat) => {
    setSelectedCategoryForPicker(cat);
  };

  // Step 2: User selects specific activity -> opens the Log Activity right panel
  const handleSelectActivity = (activityObj) => {
    const cat = selectedCategoryForPicker;
    setSelectedCategoryForPicker(null);
    setActiveFormCategory(cat);
    setActiveFormActivity(activityObj);
  };

  // Close form
  const handleCloseForm = () => {
    setActiveFormCategory(null);
    setActiveFormActivity(null);
  };

  // Return from form back to category picker
  const handleBackToCategoriesFromForm = () => {
    const currentCat = activeFormCategory;
    handleCloseForm();
    setSelectedCategoryForPicker(currentCat);
  };

  // Form submission success
  const handleActivitySubmitSuccess = (newRecord) => {
    const normalized = normalizeActivity(newRecord);
    setActivitiesList((prev) => [normalized, ...prev.filter(a => a.id !== normalized.id)]);
    setDashboardSummary((prev) => prev ? {
      ...prev,
      totalActivities: (prev.totalActivities || 0) + 1,
      pendingActivities: (prev.pendingActivities || 0) + 1,
    } : null);
    handleCloseForm();
    onToast?.({
      type: 'success',
      title: 'Activity Logged!',
      message: `Successfully recorded "${normalized.activityName}". Status: Pending verification.`,
    });
    // Immediately reload latest records and summary from MySQL database & notify other views
    loadActivitiesAndReports(true);
    window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#153A2A] text-[#4ADE80] border border-[#235841]'
              : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
          }`}>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Approved</span>
          </span>
        );
      case 'Pending':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#3A2E12] text-[#FBBF24] border border-[#594314]'
              : 'bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span>Pending</span>
          </span>
        );
      case 'Rejected':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#38161A] text-[#F87171] border border-[#592229]'
              : 'bg-red-50 text-red-600 border border-red-200'
          }`}>
            <XCircle className="w-3.5 h-3.5" />
            <span>Rejected</span>
          </span>
        );
      case 'Under Review':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#132A3E] text-[#60A5FA] border border-[#1D4060]'
              : 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span>Under Review</span>
          </span>
        );
      case 'Flagged':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#3A2315] text-[#FB923C] border border-[#59331C]'
              : 'bg-orange-50 text-orange-600 border border-orange-200'
          }`}>
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Flagged</span>
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
            {status}
          </span>
        );
    }
  };

  const getActivityIcon = (catId) => {
    switch (catId) {
      case 'waste-recycling':
        return <Recycle className="w-4 h-4 text-[#16A34A]" />;
      case 'tree-planting':
        return <Leaf className="w-4 h-4 text-[#15803D]" />;
      case 'sustainable-transport':
        return <Bus className="w-4 h-4 text-[#0284C7]" />;
      case 'energy-water':
        return <Zap className="w-4 h-4 text-[#D97706]" />;
      case 'community-awareness':
        return <Users className="w-4 h-4 text-[#7E22CE]" />;
      default:
        return <Leaf className="w-4 h-4 text-[#16A34A]" />;
    }
  };

  const filteredActivities = activitiesList
    .filter((item) => {
      if (activeFilterStatus === 'All') return true;
      return item.status === activeFilterStatus;
    })
    .sort((a, b) => {
      const dateA = new Date(a.date || a.createdAt || 0).getTime();
      const dateB = new Date(b.date || b.createdAt || 0).getTime();
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">

      {/* Main Grid: Left Workspace & Optional Right Form Panel */}
      <div className={`grid grid-cols-1 ${activeFormCategory ? 'xl:grid-cols-12 gap-8' : 'gap-8'}`}>

        {/* Left / Main Column */}
        <div className={`${activeFormCategory ? 'xl:col-span-7 2xl:col-span-8' : 'w-full'}`}>

          {/* Top Header with Campus Artwork & Top Stat Cards (Screens 2 & 5) */}
          <div className={`relative rounded-3xl overflow-hidden border p-6 sm:p-8 mb-8 shadow-xs transition-colors ${
            isDarkMode
              ? 'bg-[#122E23] border-[#1B4335]'
              : 'bg-white border-[#E5E9E5]'
          }`}>

            {/* Campus Header Watercolor Illustration Background */}
            <div className="absolute top-0 right-0 bottom-0 w-full sm:w-[50%] pointer-events-none overflow-hidden opacity-60 sm:opacity-85">
              <img
                src={campusHeaderImg}
                alt="College campus greenery illustration"
                className="w-full h-full object-cover object-right"
              />
              {/* Soft gradient blend from left */}
              <div className={`absolute inset-0 ${
                isDarkMode
                  ? 'bg-gradient-to-r from-[#122E23] via-[#122E23]/90 sm:via-[#122E23]/70 to-transparent'
                  : 'bg-gradient-to-r from-white via-white/80 sm:via-white/50 to-transparent'
              }`} />
            </div>

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">

              {/* Left Title */}
              <div className="max-w-lg">
                <span className="text-[11px] font-bold text-[#16A34A] tracking-[0.25em] uppercase font-['Outfit'] block mb-2">
                  TRACK ENVIRONMENTAL ACTIVITIES
                </span>
                <h1 className={`text-3xl sm:text-4xl lg:text-[44px] font-extrabold font-['Outfit'] tracking-tight leading-[1.08] mb-3 ${
                  isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
                }`}>
                  Small Actions.<br />
                  <span className="text-[#16A34A]">Big Change.</span>
                </h1>
                <div className={`flex items-center gap-2 text-xs sm:text-sm font-medium ${
                  isDarkMode ? 'text-[#94A3B8]' : 'text-[#475569]'
                }`}>
                  <Leaf className="w-4 h-4 text-[#16A34A] fill-[#16A34A]/20 flex-shrink-0" />
                  <span>Log your activities and help create a greener campus.</span>
                </div>
              </div>

              {/* Right Stat Pills (Screens 2 & 5 Match) */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 self-start lg:self-center">

                {/* 1. Activities Logged */}
                <div className={`px-4 py-3 rounded-2xl border flex items-center gap-3 shadow-2xs backdrop-blur-xs ${
                  isDarkMode
                    ? 'bg-[#0D231C]/90 border-[#1E4336]'
                    : 'bg-white/95 border-gray-200/80'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center flex-shrink-0">
                    <Leaf className="w-4 h-4 fill-[#16A34A]/30" />
                  </div>
                  <div>
                    <span className={`text-lg font-black font-['Outfit'] block leading-none ${
                      isDarkMode ? 'text-white' : 'text-[#0F392B]'
                    }`}>
                      {totalActivitiesCount}
                    </span>
                    <span className="text-[11px] text-gray-400 font-medium">Activities Logged</span>
                  </div>
                </div>

                {/* 2. Eco Points */}
                <div className={`px-4 py-3 rounded-2xl border flex items-center gap-3 shadow-2xs backdrop-blur-xs ${
                  isDarkMode
                    ? 'bg-[#0D231C]/90 border-[#1E4336]'
                    : 'bg-white/95 border-gray-200/80'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-[#0284C7]/15 text-[#0284C7] flex items-center justify-center flex-shrink-0">
                    <BarChart2 className="w-4 h-4" />
                  </div>
                  <div>
                    <span className={`text-lg font-black font-['Outfit'] block leading-none ${
                      isDarkMode ? 'text-white' : 'text-[#0F392B]'
                    }`}>
                      {totalEcoPoints}
                    </span>
                    <span className="text-[11px] text-gray-400 font-medium">Eco Points</span>
                  </div>
                </div>

                {/* 3. Campus Rank */}
                <div className={`px-4 py-3 rounded-2xl border flex items-center gap-3 shadow-2xs backdrop-blur-xs ${
                  isDarkMode
                    ? 'bg-[#0D231C]/90 border-[#1E4336]'
                    : 'bg-white/95 border-gray-200/80'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-[#D97706]/15 text-[#D97706] flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <span className={`text-xs font-bold font-['Outfit'] block leading-tight ${
                      isDarkMode ? 'text-white' : 'text-[#0F392B]'
                    }`}>
                      {campusRank}
                    </span>
                    <span className="text-[11px] text-gray-400 font-medium">Campus Rank</span>
                  </div>
                </div>

              </div>

            </div>
          </div>

          {/* Error State Banner with Retry */}
          {fetchError && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  {fetchError}
                </span>
              </div>
              <button
                type="button"
                onClick={() => loadActivitiesAndReports()}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* User Personal Metrics (Clean Initial Zero Values) */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-bold uppercase tracking-wider font-['Outfit'] ${
                isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
              }`}>
                Personal Environmental Account Overview
              </span>
              <span className="text-[11px] text-gray-400">
                Calculated dynamically from your actual records
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {/* Row 1: Activity Statuses */}
              {/* 1. Total activities */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Total Activities</span>
                <span className={`text-xl font-extrabold font-['Outfit'] block ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                  {totalActivitiesCount}
                </span>
                <span className="text-[10px] text-gray-400">Logged actions</span>
              </div>

              {/* 2. Approved activities */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Approved Activities</span>
                <span className="text-xl font-extrabold font-['Outfit'] text-[#16A34A] block">
                  {approvedActivitiesCount}
                </span>
                <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400">Verified actions</span>
              </div>

              {/* 3. Pending activities */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Pending Activities</span>
                <span className="text-xl font-extrabold font-['Outfit'] text-[#D97706] block">
                  {pendingActivitiesCount}
                </span>
                <span className="text-[10px] text-amber-600/80 dark:text-amber-400">Under review</span>
              </div>

              {/* Row 2: Points & Performance */}
              {/* 4. Rejected activities */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Rejected Activities</span>
                <span className="text-xl font-extrabold font-['Outfit'] text-red-500 block">
                  {rejectedActivitiesCount}
                </span>
                <span className="text-[10px] text-red-400">Returned</span>
              </div>

              {/* 5. Total Eco Points */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Total Eco Points</span>
                <span className="text-xl font-extrabold font-['Outfit'] text-[#16A34A] block">
                  {totalEcoPoints}
                </span>
                <span className="text-[10px] text-gray-400">Earned points</span>
              </div>

              {/* 6. Leaderboard points */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Leaderboard Points</span>
                <span className="text-xl font-extrabold font-['Outfit'] text-[#D97706] block">
                  {leaderboardPoints}
                </span>
                <span className="text-[10px] text-gray-400">Standings score</span>
              </div>

              {/* Row 3: Campus Participation */}
              {/* 7. Campaigns joined */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Campaigns Joined</span>
                <span className="text-xl font-extrabold font-['Outfit'] text-[#0284C7] block">
                  {campaignsJoinedCount}
                </span>
                <span className="text-[10px] text-gray-400">Active pledges</span>
              </div>

              {/* 8. Issues reported */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Issues Reported</span>
                <span className={`text-xl font-extrabold font-['Outfit'] block ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                  {issuesReportedCount}
                </span>
                <span className="text-[10px] text-gray-400">Campus reports</span>
              </div>

              {/* 9. Resolved reports */}
              <div className={`p-3.5 rounded-2xl border transition-colors ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
              }`}>
                <span className="text-[11px] text-gray-400 block mb-1">Resolved Reports</span>
                <span className="text-xl font-extrabold font-['Outfit'] text-[#16A34A] block">
                  {resolvedReportsCount}
                </span>
                <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400">Closed issues</span>
              </div>
            </div>
          </div>

          {/* Category Cards Section */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-bold uppercase tracking-wider font-['Outfit'] ${
                  isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
                }`}>
                  Activity Categories
                </span>
                <span className="text-xs text-gray-400">({categories.length} available)</span>
              </div>
              <span className="text-xs text-gray-400">
                Click any card to select an activity
              </span>
            </div>

            {/* Row 1: 3 cards on desktop */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 mb-4 sm:mb-5">
              {categories.slice(0, 3).map((cat) => (
                <motion.div
                  key={cat.id}
                  onClick={() => handleCategoryCardClick(cat)}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative rounded-3xl p-5 border cursor-pointer transition-all ${
                    isDarkMode
                      ? 'bg-[#122E23] border-[#1B4335] hover:border-[#22C55E]/70 shadow-xs'
                      : `${cat.bgClass} ${cat.borderClass} ${cat.cardBorderHover} shadow-xs hover:shadow-md`
                  } flex flex-col justify-between overflow-hidden group`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className={`w-16 h-16 rounded-2xl p-2 border flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform ${
                      isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-white/80 border-white'
                    }`}>
                      <img src={cat.image} alt={cat.title} className="w-full h-full object-contain" />
                    </div>
                  </div>

                  <div>
                    <h3 className={`text-base sm:text-lg font-bold font-['Outfit'] mb-1 leading-snug ${
                      isDarkMode ? 'text-white' : 'text-[#0F392B]'
                    }`}>
                      {cat.title}
                    </h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-400 font-medium">
                        {cat.badgeText}
                      </span>
                      <div className={`w-8 h-8 rounded-full ${cat.arrowBg} text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform`}>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Row 2: 2 cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {categories.slice(3, 5).map((cat) => (
                <motion.div
                  key={cat.id}
                  onClick={() => handleCategoryCardClick(cat)}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative rounded-3xl p-5 border cursor-pointer transition-all ${
                    isDarkMode
                      ? 'bg-[#122E23] border-[#1B4335] hover:border-[#22C55E]/70 shadow-xs'
                      : `${cat.bgClass} ${cat.borderClass} ${cat.cardBorderHover} shadow-xs hover:shadow-md`
                  } flex flex-col justify-between overflow-hidden group`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className={`w-16 h-16 rounded-2xl p-2 border flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform ${
                      isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-white/80 border-white'
                    }`}>
                      <img src={cat.image} alt={cat.title} className="w-full h-full object-contain" />
                    </div>
                  </div>

                  <div>
                    <h3 className={`text-base sm:text-lg font-bold font-['Outfit'] mb-1 leading-snug ${
                      isDarkMode ? 'text-white' : 'text-[#0F392B]'
                    }`}>
                      {cat.title}
                    </h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-400 font-medium">
                        {cat.badgeText}
                      </span>
                      <div className={`w-8 h-8 rounded-full ${cat.arrowBg} text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform`}>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Recent Activities Section */}
          <div className={`rounded-3xl border p-6 shadow-xs transition-colors ${
            isDarkMode
              ? 'bg-[#122E23] border-[#1B4335]'
              : 'bg-white border-[#E5E9E5]'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className={`text-lg font-bold font-['Outfit'] ${
                  isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
                }`}>
                  Recent Activities
                </h3>
                <span className="text-xs text-gray-400">
                  Logged submissions across the campus community
                </span>
              </div>

              {activitiesList.length > 0 && (
                <button
                  onClick={() => setShowViewAllModal(true)}
                  className="text-xs font-semibold text-[#16A34A] hover:text-[#0F392B] dark:hover:text-[#4ADE80] inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Activities Table or Clean Empty State (Screens 2 & 5) */}
            {loading && activitiesList.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="w-8 h-8 border-2 border-[#16A34A] border-t-transparent rounded-full animate-spin mb-3"></div>
                <span className="text-xs text-gray-400">Loading your activity history...</span>
              </div>
            ) : activitiesList.length === 0 ? (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                  isDarkMode ? 'bg-[#0D231C] text-[#22C55E]' : 'bg-[#EAF8EC] text-[#16A34A]'
                }`}>
                  <Leaf className="w-7 h-7" />
                </div>
                <h4 className={`text-base font-bold font-['Outfit'] mb-1 ${
                  isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
                }`}>
                  No activities logged yet.
                </h4>
                <p className="text-xs text-gray-400 max-w-sm mb-4">
                  Start tracking your environmental actions to see your contributions here.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (categories.length > 0) {
                      handleCategoryCardClick(categories[0]);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-all shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Leaf className="w-3.5 h-3.5" />
                  <span>Track Activities</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 dark:border-[#1E4336] text-gray-400 text-[11px] font-semibold uppercase tracking-wider">
                      <th className="pb-3 font-medium">Activity</th>
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium">Quantity</th>
                      <th className="pb-3 font-medium">Status</th>
                      <th className="pb-3 font-medium">Points</th>
                      <th className="pb-3 font-medium w-6"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 dark:divide-[#1A3D2F]">
                    {activitiesList.slice(0, 5).map((act) => (
                      <tr
                        key={act.id}
                        className={`transition-colors ${
                          isDarkMode ? 'hover:bg-[#0D231C]/60' : 'hover:bg-gray-50/60'
                        }`}
                      >
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                              isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-gray-50 border-gray-100'
                            }`}>
                              {getActivityIcon(act.categoryId)}
                            </div>
                            <div>
                              <span className={`font-semibold block truncate max-w-[200px] sm:max-w-[240px] ${
                                isDarkMode ? 'text-gray-200' : 'text-gray-800'
                              }`}>
                                {act.activityName}
                              </span>
                              <span className="text-[10px] text-gray-400 block truncate">
                                {act.categoryName}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 text-gray-400 whitespace-nowrap">
                          {act.date}
                        </td>
                        <td className={`py-3.5 font-medium whitespace-nowrap ${
                          isDarkMode ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          {act.quantity}
                        </td>
                        <td className="py-3.5 whitespace-nowrap">
                          {getStatusBadge(act.status)}
                        </td>
                        <td className="py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1 font-bold text-[#16A34A]">
                            <span>{act.points}</span>
                            {act.points !== '—' && <Leaf className="w-3.5 h-3.5 fill-[#16A34A]" />}
                          </div>
                        </td>
                        <td className="py-3.5 text-gray-400 text-right">
                          {act.photoUrl ? (
                            <button
                              onClick={() => setSelectedEvidenceUrl(act.photoUrl)}
                              className="p-1.5 hover:text-emerald-500 rounded-lg cursor-pointer transition-colors"
                              title="View photo evidence"
                            >
                              <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            </button>
                          ) : (
                            <button className="p-1 hover:text-gray-700 dark:hover:text-white rounded-lg cursor-pointer">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Dynamic Activity Logging Form Panel */}
        {activeFormCategory && (
          <div className="xl:col-span-5 2xl:col-span-4">
            <div className="sticky top-6">
              <ActivityFormPanel
                category={activeFormCategory}
                initialActivity={activeFormActivity}
                onClose={handleCloseForm}
                onBackToCategories={handleBackToCategoriesFromForm}
                onSubmitSuccess={handleActivitySubmitSuccess}
                isDarkMode={isDarkMode}
              />
            </div>
          </div>
        )}

      </div>

      {/* Step 1: Category Activity Selection Modal */}
      <AnimatePresence>
        {selectedCategoryForPicker && (
          <CategoryActivityPicker
            category={selectedCategoryForPicker}
            onClose={() => setSelectedCategoryForPicker(null)}
            onSelectActivity={handleSelectActivity}
            isDarkMode={isDarkMode}
          />
        )}
      </AnimatePresence>

      {/* View All Activities Modal */}
      <AnimatePresence>
        {showViewAllModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-4xl rounded-3xl p-6 sm:p-7 border shadow-2xl max-h-[88vh] flex flex-col ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335] text-white' : 'bg-white border-[#E5E9E5] text-gray-800'
              }`}
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-[#1E4336] mb-4">
                <div>
                  <h3 className={`text-xl font-bold font-['Outfit'] ${
                    isDarkMode ? 'text-white' : 'text-[#0F392B]'
                  }`}>
                    All Environmental Activities
                  </h3>
                  <span className="text-xs text-gray-400">
                    Comprehensive log of student actions and verification records
                  </span>
                </div>
                <button
                  onClick={() => setShowViewAllModal(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#0D231C] text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filters & Sort Controls */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                {/* Status Filters */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                  {['All', 'Pending', 'Under Review', 'Approved', 'Rejected'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setActiveFilterStatus(status)}
                      className={`px-3 py-1.5 rounded-full font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        activeFilterStatus === status
                          ? 'bg-[#16A34A] text-white shadow-xs'
                          : isDarkMode
                            ? 'bg-[#0D231C] text-gray-400 hover:text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {/* Sort Order Toggle */}
                <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-shrink-0 self-end sm:self-auto">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <span>Sort:</span>
                  <button
                    onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
                    className={`font-semibold underline cursor-pointer ${
                      isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                    }`}
                  >
                    {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
                  </button>
                </div>
              </div>

              {/* Scrollable List */}
              <div className="flex-1 overflow-y-auto divide-y divide-gray-100 dark:divide-[#1A3D2F] pr-1">
                {filteredActivities.length === 0 ? (
                  <div className="py-12 text-center text-gray-400 text-xs">
                    No activities matching this filter.
                  </div>
                ) : (
                  filteredActivities.map((act) => (
                    <div key={act.id} className="py-3.5 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-3 text-xs sm:text-sm">
                        <div className="flex items-start gap-3">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border mt-0.5 ${
                            isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-gray-50 border-gray-100'
                          }`}>
                            {getActivityIcon(act.categoryId)}
                          </div>
                          <div>
                            <span className={`font-semibold block ${
                              isDarkMode ? 'text-white' : 'text-gray-800'
                            }`}>
                              {act.activityName}
                            </span>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-400 mt-0.5">
                              <span>{act.date}</span>
                              <span>•</span>
                              <span>{act.categoryName}</span>
                              <span>•</span>
                              <span>{act.location || 'Campus'}</span>
                              <span>•</span>
                              <span className={`font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{act.quantity}</span>
                            </div>
                            {act.statement && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 italic">
                                &ldquo;{act.statement}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 flex-shrink-0">
                          {act.photoUrl && (
                            <button
                              onClick={() => setSelectedEvidenceUrl(act.photoUrl)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1 cursor-pointer hover:bg-emerald-500/25 transition-colors"
                              title="View photo evidence"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Evidence</span>
                            </button>
                          )}
                          {getStatusBadge(act.status)}
                          <div className="flex items-center gap-1 font-bold text-[#16A34A] text-xs min-w-[45px] justify-end">
                            <span>{act.points}</span>
                            {act.points !== '—' && <Leaf className="w-3 h-3 fill-[#16A34A]" />}
                          </div>
                        </div>
                      </div>

                      {/* Admin Note or Rejection Reason if present */}
                      {(act.adminNote || act.rejectionReason) && (
                        <div className={`mt-1 p-2.5 rounded-xl text-xs border ${
                          act.status === 'Rejected'
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        }`}>
                          <span className="font-bold">
                            {act.status === 'Rejected' ? 'Rejection Reason: ' : 'Admin Review Note: '}
                          </span>
                          <span>{act.rejectionReason || act.adminNote}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Photo Evidence Lightbox Modal */}
      <AnimatePresence>
        {selectedEvidenceUrl && (
          <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative max-w-2xl w-full bg-black/60 rounded-3xl p-4 border border-white/20 shadow-2xl flex flex-col items-center"
            >
              <button
                onClick={() => setSelectedEvidenceUrl(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Close photo preview"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-full max-h-[70vh] flex items-center justify-center overflow-hidden rounded-2xl mt-4">
                <img
                  src={selectedEvidenceUrl}
                  alt="Activity photo evidence"
                  className="max-h-[70vh] w-auto object-contain rounded-xl"
                />
              </div>
              <span className="text-xs text-gray-300 mt-3 font-medium">
                Uploaded Verification Photo Evidence
              </span>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
