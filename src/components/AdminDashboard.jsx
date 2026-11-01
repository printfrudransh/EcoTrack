import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Users,
  Search,
  Moon,
  Sun,
  FileText,
  AlertTriangle,
  Image as ImageIcon,
  X,
  Home,
  CheckSquare,
  Megaphone,
  BarChart3,
  Award,
  ChevronDown,
  ChevronRight,
  Recycle,
  CloudSun,
  Droplet,
  Layers,
  MapPin,
  Menu,
  Leaf,
  GraduationCap,
  Bell,
  User as UserIcon,
} from 'lucide-react';
import { fetchLeaderboardUsers } from '../services/auth';
import { fetchAdminActivitiesApi, updateActivityStatusApi } from '../services/activities';
import { fetchAdminReportsApi, updateReportStatusApi } from '../services/reports';

// Subcomponents
import AdminOverviewView from './admin/AdminOverviewView';
import WasteRecyclingAnalytics from './admin/analytics/WasteRecyclingAnalytics';
import CarbonImpactAnalytics from './admin/analytics/CarbonImpactAnalytics';
import WaterEnergyAnalytics from './admin/analytics/WaterEnergyAnalytics';
import CategoryWiseImpact from './admin/analytics/CategoryWiseImpact';
import CampusParticipation from './admin/analytics/CampusParticipation';
import CampaignPerformanceAnalytics from './admin/analytics/CampaignPerformanceAnalytics';
import EnvironmentalReportsAnalytics from './admin/analytics/EnvironmentalReportsAnalytics';
import CampaignManagementView from './admin/CampaignManagementView';
import PointsManagementView from './admin/PointsManagementView';
import AuditLogsView from './admin/AuditLogsView';
import CampusIllustration from './admin/CampusIllustration';

export default function AdminDashboard({
  user,
  onLogout,
  onNavigateToPublic,
  onNavigateToStudentDashboard,
  isDarkMode = false,
  onToggleTheme,
}) {
  // Navigation active tab:
  // 'overview' | 'activities' | 'users' | 'reports' | 'campaigns' | 'points' | 'audit-logs' |
  // 'analytics-waste' | 'analytics-carbon' | 'analytics-water-energy' | 'analytics-categories' |
  // 'analytics-participation' | 'analytics-campaigns' | 'analytics-reports'
  const [activeTab, setActiveTab] = useState('overview');

  // Overview Analytics dropdown expanded state
  const isAnalyticsActive = activeTab.startsWith('analytics-');
  const [analyticsExpanded, setAnalyticsExpanded] = useState(true);

  // Mobile sidebar open state
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Data states for activities, reports, users
  const [usersList, setUsersList] = useState([]);
  const [activitiesList, setActivitiesList] = useState([]);
  const [reportsList, setReportsList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Verification filters
  const [activityStatusFilter, setActivityStatusFilter] = useState('All');
  const [reportStatusFilter, setReportStatusFilter] = useState('All');

  // Review Modals
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [actReviewStatus, setActReviewStatus] = useState('Approved');
  const [actAdminNote, setActAdminNote] = useState('');
  const [actRejectionReason, setActRejectionReason] = useState('');
  const [actReviewLoading, setActReviewLoading] = useState(false);
  const [actReviewError, setActReviewError] = useState('');

  const [selectedReport, setSelectedReport] = useState(null);
  const [repReviewStatus, setRepReviewStatus] = useState('In Progress');
  const [repResolutionNote, setRepResolutionNote] = useState('');
  const [repRejectionReason, setRepRejectionReason] = useState('');
  const [repReviewLoading, setRepReviewLoading] = useState(false);
  const [repReviewError, setRepReviewError] = useState('');

  const [selectedPhotoPreview, setSelectedPhotoPreview] = useState(null);
  const [showTopNotifications, setShowTopNotifications] = useState(false);
  const [showTopProfileMenu, setShowTopProfileMenu] = useState(false);

  const isAuthorized = user?.role === 'admin';

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [usersData, actsData, repsData] = await Promise.all([
        fetchLeaderboardUsers(),
        fetchAdminActivitiesApi('All'),
        fetchAdminReportsApi('All'),
      ]);

      if (usersData?.users) setUsersList(usersData.users);
      if (actsData?.success && actsData.activities) setActivitiesList(actsData.activities);
      if (repsData?.success && repsData.reports) setReportsList(repsData.reports);
    } catch (err) {
      console.error('Failed to load admin verification data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      loadAdminData();
    }
  }, [isAuthorized]);

  // Keep Overview Analytics expanded if an analytics page is active
  useEffect(() => {
    if (isAnalyticsActive) {
      setAnalyticsExpanded(true);
    }
  }, [isAnalyticsActive]);

  if (!isAuthorized) {
    return (
      <div className={`min-h-screen w-full flex items-center justify-center p-6 ${
        isDarkMode ? 'bg-[#061611] text-[#E2E8F0]' : 'bg-[#F8FAF7] text-[#1E293B]'
      }`}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`max-w-md w-full p-8 rounded-3xl border text-center shadow-xl ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold font-['Outfit'] mb-2">Access Denied</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            You are signed in as <span className="font-semibold text-emerald-600">{user?.name || user?.email}</span>. Institutional administrator privileges are required to view this area.
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={onNavigateToStudentDashboard}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Open Student Dashboard
            </button>
            <button
              onClick={onNavigateToPublic}
              className={`w-full py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                isDarkMode ? 'border-[#1E4336] text-gray-300 hover:bg-[#122E23]' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Go to Homepage
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Activity Review Handlers
  const handleOpenActivityReview = (act) => {
    setSelectedActivity(act);
    setActReviewStatus(act.status === 'Pending' ? 'Approved' : act.status);
    setActAdminNote(act.admin_note || '');
    setActRejectionReason(act.rejection_reason || '');
    setActReviewError('');
  };

  const handleSaveActivityReview = async () => {
    if (!selectedActivity) return;
    setActReviewLoading(true);
    setActReviewError('');

    if (actReviewStatus === 'Rejected' && !actRejectionReason.trim()) {
      setActReviewError('A rejection reason is required when rejecting an activity.');
      setActReviewLoading(false);
      return;
    }

    try {
      const res = await updateActivityStatusApi(selectedActivity.activity_id || selectedActivity.id, {
        status: actReviewStatus,
        adminNote: actAdminNote.trim(),
        rejectionReason: actRejectionReason.trim(),
      });

      if (res.success) {
        setSelectedActivity(null);
        await loadAdminData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setActReviewError(res.error || 'Failed to update activity review.');
      }
    } catch {
      setActReviewError('Network error updating activity.');
    } finally {
      setActReviewLoading(false);
    }
  };

  // Report Review Handlers
  const handleOpenReportReview = (rep) => {
    setSelectedReport(rep);
    setRepReviewStatus(rep.status);
    setRepResolutionNote(rep.resolution_note || '');
    setRepRejectionReason(rep.rejection_reason || '');
    setRepReviewError('');
  };

  const handleSaveReportReview = async () => {
    if (!selectedReport) return;
    setRepReviewLoading(true);
    setRepReviewError('');

    if (repReviewStatus === 'Resolved' && !repResolutionNote.trim()) {
      setRepReviewError('A resolution note is required when marking a report as Resolved.');
      setRepReviewLoading(false);
      return;
    }

    if (repReviewStatus === 'Rejected' && !repRejectionReason.trim()) {
      setRepReviewError('A rejection reason is required when rejecting a report.');
      setRepReviewLoading(false);
      return;
    }

    try {
      const res = await updateReportStatusApi(selectedReport.report_id || selectedReport.id, {
        status: repReviewStatus,
        resolutionNote: repResolutionNote.trim(),
        rejectionReason: repRejectionReason.trim(),
        adminNote: repResolutionNote.trim() || repRejectionReason.trim(),
      });

      if (res.success) {
        setSelectedReport(null);
        await loadAdminData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setRepReviewError(res.error || 'Failed to update report status.');
      }
    } catch {
      setRepReviewError('Network error updating report.');
    } finally {
      setRepReviewLoading(false);
    }
  };

  // Filtered lists
  const filteredActivities = activitiesList.filter((act) => {
    const matchStatus = activityStatusFilter === 'All' || act.status === activityStatusFilter;
    const q = searchTerm.toLowerCase();
    const matchSearch =
      (act.activity_name || '').toLowerCase().includes(q) ||
      (act.category_name || '').toLowerCase().includes(q) ||
      (act.student_name || act.full_name || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const filteredReports = reportsList.filter((rep) => {
    const matchStatus = reportStatusFilter === 'All' || rep.status === reportStatusFilter;
    const q = searchTerm.toLowerCase();
    const matchSearch =
      (rep.title || '').toLowerCase().includes(q) ||
      (rep.reference_id || '').toLowerCase().includes(q) ||
      (rep.category || '').toLowerCase().includes(q) ||
      (rep.student_name || rep.full_name || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const filteredUsers = usersList.filter((u) => {
    const q = searchTerm.toLowerCase();
    return (
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.college || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  });

  const handleNavClick = (tab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pendingActivitiesCount = activitiesList.filter(a => a.status === 'Pending').length;
  const pendingReportsCount = reportsList.filter(r => r.status === 'Pending').length;

  return (
    <div className={`min-h-screen w-full flex font-['Plus_Jakarta_Sans',sans-serif] ${
      isDarkMode ? 'bg-[#081711] text-[#E2E8F0]' : 'bg-[#F3F8F0] text-[#172B22]'
    }`}>
      {/* ========================================================================= */}
      {/* 3. ADMIN SIDEBAR (Deep Forest-Green matching Reference Image)            */}
      {/* ========================================================================= */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#063D2C] text-white flex flex-col justify-between border-r border-[#0A4D38] transition-transform duration-300 lg:translate-x-0 ${
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Top: EcoTrack Logo & Branding */}
        <div className="flex flex-col">
          <div className="p-5 flex items-center justify-between border-b border-[#0A4D38]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md">
                <Leaf className="w-5 h-5 fill-white/20" />
              </div>
              <div>
                <span className="text-xl font-bold font-['Outfit'] tracking-tight block leading-none">
                  EcoTrack
                </span>
                <span className="text-[10px] font-semibold text-emerald-400 tracking-wider uppercase block mt-1">
                  Admin Portal
                </span>
              </div>
            </div>

            {/* Close button on mobile */}
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 flex flex-col gap-1 text-xs font-semibold overflow-y-auto max-h-[calc(100vh-230px)]">
            {/* 1. Overview */}
            <button
              onClick={() => handleNavClick('overview')}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Overview</span>
            </button>

            {/* 2. Activity Verification */}
            <button
              onClick={() => handleNavClick('activities')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'activities'
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <CheckSquare className="w-4 h-4 shrink-0" />
                <span>Activity Verification</span>
              </div>
              {pendingActivitiesCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                  {pendingActivitiesCount}
                </span>
              )}
            </button>

            {/* 3. User Management */}
            <button
              onClick={() => handleNavClick('users')}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>User Management</span>
            </button>

            {/* 4. Reports Management */}
            <button
              onClick={() => handleNavClick('reports')}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Reports Management</span>
              </div>
              {pendingReportsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white">
                  {pendingReportsCount}
                </span>
              )}
            </button>

            {/* 5. Campaign Management */}
            <button
              onClick={() => handleNavClick('campaigns')}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'campaigns'
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
              }`}
            >
              <Megaphone className="w-4 h-4 shrink-0" />
              <span>Campaign Management</span>
            </button>

            {/* 6. Overview Analytics – Expandable Dropdown with exactly 7 sub-items */}
            <div className="flex flex-col">
              <button
                onClick={() => setAnalyticsExpanded(!analyticsExpanded)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                  isAnalyticsActive && !analyticsExpanded
                    ? 'bg-[#16A34A] text-white shadow-sm'
                    : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>Overview Analytics</span>
                </div>
                {analyticsExpanded ? (
                  <ChevronDown className="w-4 h-4 text-gray-400 transition-transform duration-200" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-gray-400 transition-transform duration-200" />
                )}
              </button>

              {/* Submenu: 7 Dedicated Analytics Pages */}
              {analyticsExpanded && (
                <div className="flex flex-col pl-4 pr-1 py-1 gap-0.5 border-l border-[#0D3828] ml-4 mt-1">
                  <button
                    onClick={() => handleNavClick('analytics-waste')}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                      activeTab === 'analytics-waste'
                        ? 'bg-emerald-600/30 text-emerald-300 font-bold border border-emerald-500/40'
                        : 'text-gray-400 hover:bg-[#0B2C1F] hover:text-gray-200'
                    }`}
                  >
                    <Recycle className="w-3.5 h-3.5 shrink-0" />
                    <span>Waste & Recycling Analytics</span>
                  </button>

                  <button
                    onClick={() => handleNavClick('analytics-carbon')}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                      activeTab === 'analytics-carbon'
                        ? 'bg-emerald-600/30 text-emerald-300 font-bold border border-emerald-500/40'
                        : 'text-gray-400 hover:bg-[#0B2C1F] hover:text-gray-200'
                    }`}
                  >
                    <CloudSun className="w-3.5 h-3.5 shrink-0" />
                    <span>Carbon Impact Analytics</span>
                  </button>

                  <button
                    onClick={() => handleNavClick('analytics-water-energy')}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                      activeTab === 'analytics-water-energy'
                        ? 'bg-emerald-600/30 text-emerald-300 font-bold border border-emerald-500/40'
                        : 'text-gray-400 hover:bg-[#0B2C1F] hover:text-gray-200'
                    }`}
                  >
                    <Droplet className="w-3.5 h-3.5 shrink-0" />
                    <span>Water & Energy Analytics</span>
                  </button>

                  <button
                    onClick={() => handleNavClick('analytics-categories')}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                      activeTab === 'analytics-categories'
                        ? 'bg-emerald-600/30 text-emerald-300 font-bold border border-emerald-500/40'
                        : 'text-gray-400 hover:bg-[#0B2C1F] hover:text-gray-200'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span>Category-wise Impact</span>
                  </button>

                  <button
                    onClick={() => handleNavClick('analytics-participation')}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                      activeTab === 'analytics-participation'
                        ? 'bg-emerald-600/30 text-emerald-300 font-bold border border-emerald-500/40'
                        : 'text-gray-400 hover:bg-[#0B2C1F] hover:text-gray-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>Campus Participation</span>
                  </button>

                  <button
                    onClick={() => handleNavClick('analytics-campaigns')}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                      activeTab === 'analytics-campaigns'
                        ? 'bg-emerald-600/30 text-emerald-300 font-bold border border-emerald-500/40'
                        : 'text-gray-400 hover:bg-[#0B2C1F] hover:text-gray-200'
                    }`}
                  >
                    <Megaphone className="w-3.5 h-3.5 shrink-0" />
                    <span>Campaign Performance</span>
                  </button>

                  <button
                    onClick={() => handleNavClick('analytics-reports')}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                      activeTab === 'analytics-reports'
                        ? 'bg-emerald-600/30 text-emerald-300 font-bold border border-emerald-500/40'
                        : 'text-gray-400 hover:bg-[#0B2C1F] hover:text-gray-200'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>Environmental Reports</span>
                  </button>
                </div>
              )}
            </div>

            {/* 7. Points Management */}
            <button
              onClick={() => handleNavClick('points')}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'points'
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
              }`}
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>Points Management</span>
            </button>

            {/* 8. Audit Logs */}
            <button
              onClick={() => handleNavClick('audit-logs')}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer ${
                activeTab === 'audit-logs'
                  ? 'bg-[#16A34A] text-white shadow-sm'
                  : 'text-gray-300 hover:bg-[#0B2C1F] hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Audit Logs</span>
            </button>
          </nav>
        </div>

        {/* Bottom Campus Graphic matching Reference Image */}
        <div className="border-t border-[#0E3524] bg-[#031810]">
          <CampusIllustration />
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* ========================================================================= */}
      {/* MAIN CONTENT AREA */}
      {/* ========================================================================= */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile Header Bar */}
        <div className="lg:hidden sticky top-0 z-20 flex items-center justify-between p-4 bg-[#052016] text-white border-b border-[#0D3828]">
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-emerald-400" />
            <span className="font-bold font-['Outfit'] text-base">EcoTrack Admin</span>
          </div>
          <div className="flex items-center gap-2">
            {onToggleTheme && (
              <button onClick={onToggleTheme} className="p-1.5 text-gray-300 hover:text-white cursor-pointer">
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Top Header Bar matching Reference Design */}
        <div className="hidden lg:flex items-center justify-between px-8 py-3.5 border-b border-[#DCEBDD] dark:border-[#1E4336] bg-white/70 dark:bg-[#071F17]/70 backdrop-blur-xs text-xs sticky top-0 z-20">
          {/* Left: Campus Oversight Pill */}
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-2xs">
            <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-bold text-[#172B22] dark:text-gray-200">Campus Oversight:</span>
            <span className="text-[#728078] dark:text-gray-400">{user?.college || 'BMS College of Engineering'}</span>
            <span className="text-gray-300 dark:text-gray-600">&bull;</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">SDG 13 – Climate Action</span>
          </div>

          {/* Center: Global Search Bar */}
          <div className="relative max-w-sm xl:max-w-md w-full mx-4">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search admin records, students, campaigns..."
              className="w-full pl-9 pr-4 py-1.5 rounded-full text-xs border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] text-[#172B22] dark:text-gray-200 shadow-2xs placeholder-gray-400 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Right: Controls & Profile */}
          <div className="flex items-center gap-3">
            {/* Theme Toggle Button */}
            {onToggleTheme && (
              <button
                onClick={onToggleTheme}
                className="w-8 h-8 rounded-full border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-2xs flex items-center justify-center text-gray-600 dark:text-gray-300 hover:text-emerald-600 cursor-pointer transition-colors"
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
              </button>
            )}

            {/* Notifications Button */}
            <div className="relative">
              <button
                onClick={() => setShowTopNotifications(!showTopNotifications)}
                className="w-8 h-8 rounded-full border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-2xs flex items-center justify-center text-gray-600 dark:text-gray-300 hover:text-emerald-600 cursor-pointer transition-colors relative"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-1.5 ring-2 ring-white dark:ring-[#0B231B]" />
              </button>

              {showTopNotifications && (
                <div className="absolute right-0 mt-2 w-72 p-3 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xl z-50 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-[#1E4336]">
                    <span className="font-bold text-gray-900 dark:text-white">Admin Notifications</span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Live System</span>
                  </div>
                  <div className="flex flex-col gap-2 mt-2">
                    <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-800 dark:text-emerald-300">
                      <p className="font-semibold">New Activity Logged</p>
                      <p className="text-[10px] opacity-80">Students submitted campus waste segregation evidence.</p>
                    </div>
                    <div className="p-2 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300">
                      <p className="font-semibold">Action Items Pending</p>
                      <p className="text-[10px] opacity-80">{pendingActivitiesCount} activities awaiting verification.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Administrator Profile Pill */}
            <div className="relative">
              <button
                onClick={() => setShowTopProfileMenu(!showTopProfileMenu)}
                className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-2xs hover:border-emerald-500 transition-colors cursor-pointer text-left"
              >
                <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0 font-bold shadow-xs">
                  <UserIcon className="w-3.5 h-3.5" />
                </div>
                <div className="hidden sm:block leading-tight">
                  <div className="text-xs font-bold text-[#172B22] dark:text-white truncate max-w-[110px]">
                    {user?.name || user?.fullName || 'Demo Admin'}
                  </div>
                  <div className="text-[10px] text-[#728078] dark:text-gray-400 truncate max-w-[110px]">
                    {user?.email || 'admin@ecotrack.demo'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {showTopProfileMenu && (
                <div className="absolute right-0 mt-2 w-56 p-2 rounded-2xl border border-[#DCEBDD] dark:border-[#1E4336] bg-white dark:bg-[#0B231B] shadow-xl z-50 text-xs">
                  <div className="px-3 py-2 border-b border-gray-100 dark:border-[#1E4336] mb-1">
                    <span className="font-bold text-gray-900 dark:text-white block">
                      {user?.name || 'Demo Admin'}
                    </span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider">
                      Campus Administrator
                    </span>
                  </div>
                  <button
                    onClick={() => { setShowTopProfileMenu(false); onNavigateToStudentDashboard?.(); }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F3F8F0] dark:hover:bg-[#122E23] text-gray-700 dark:text-gray-300 flex items-center gap-2 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>Student Portal View</span>
                  </button>
                  <button
                    onClick={() => { setShowTopProfileMenu(false); onNavigateToPublic?.(); }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F3F8F0] dark:hover:bg-[#122E23] text-gray-700 dark:text-gray-300 flex items-center gap-2 cursor-pointer"
                  >
                    <Home className="w-4 h-4 text-teal-600" />
                    <span>Public Site</span>
                  </button>
                  <button
                    onClick={() => { setShowTopProfileMenu(false); handleNavClick('audit-logs'); }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#F3F8F0] dark:hover:bg-[#122E23] text-gray-700 dark:text-gray-300 flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-sky-600" />
                    <span>Security & Audit Logs</span>
                  </button>
                  <button
                    onClick={() => { setShowTopProfileMenu(false); onLogout?.(); }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-600 flex items-center gap-2 cursor-pointer mt-1"
                  >
                    <X className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main View Container */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">
          {/* 1. ADMIN OVERVIEW (Matches Reference Image Exactly) */}
          {activeTab === 'overview' && (
            <AdminOverviewView
              user={user}
              onNavigateTab={handleNavClick}
              onLogout={onLogout}
              isDarkMode={isDarkMode}
            />
          )}

          {/* 2. ACTIVITY VERIFICATION */}
          {activeTab === 'activities' && (
            <div className={`rounded-3xl border overflow-hidden ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
            }`}>
              <div className="p-6 border-b border-gray-200 dark:border-[#1E4336] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold font-['Outfit']">Student Activity Submissions</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Review student evidence, approve verifications, and award eco points
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs">
                    {['All', 'Pending', 'Under Review', 'Approved', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setActivityStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-xl font-medium transition-colors cursor-pointer ${
                          activityStatusFilter === st
                            ? 'bg-teal-600 text-white'
                            : isDarkMode
                              ? 'bg-[#071B15] text-gray-400 hover:text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search activity or student..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none ${
                        isDarkMode
                          ? 'bg-[#071B15] border-[#1E4336] text-white'
                          : 'bg-[#F8FAF7] border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-600'
                  }`}>
                    <tr>
                      <th className="py-3 px-5 font-semibold">ID</th>
                      <th className="py-3 px-5 font-semibold">Student</th>
                      <th className="py-3 px-5 font-semibold">Category & Activity</th>
                      <th className="py-3 px-5 font-semibold">Quantity</th>
                      <th className="py-3 px-5 font-semibold">Date</th>
                      <th className="py-3 px-5 font-semibold">Evidence</th>
                      <th className="py-3 px-5 font-semibold">Status</th>
                      <th className="py-3 px-5 font-semibold">Points</th>
                      <th className="py-3 px-5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-[#1E4336]">
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-gray-400">Loading activities from MySQL...</td>
                      </tr>
                    ) : filteredActivities.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-gray-400">No activity submissions matching this filter.</td>
                      </tr>
                    ) : (
                      filteredActivities.map((act) => (
                        <tr key={act.activity_id || act.id} className="hover:bg-teal-500/5 transition-colors">
                          <td className="py-3.5 px-5 font-mono text-gray-400">#{act.activity_id || act.id}</td>
                          <td className="py-3.5 px-5">
                            <span className="font-semibold block">{act.student_name || act.full_name || `User #${act.user_id}`}</span>
                            <span className="text-[11px] text-gray-400 block">{act.college || act.email || ''}</span>
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="font-semibold block text-emerald-600 dark:text-emerald-400">{act.activity_name}</span>
                            <span className="text-[10px] text-gray-400 block">{act.category_name}</span>
                          </td>
                          <td className="py-3.5 px-5 font-medium">{act.quantity ? `${act.quantity} ${act.unit || ''}` : '—'}</td>
                          <td className="py-3.5 px-5 text-gray-400 whitespace-nowrap">
                            {act.activity_date ? String(act.activity_date).slice(0, 10) : '—'}
                          </td>
                          <td className="py-3.5 px-5">
                            {act.photo_url ? (
                              <button
                                onClick={() => setSelectedPhotoPreview(act.photo_url)}
                                className="px-2 py-1 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 hover:bg-teal-500/25 border border-teal-500/30 flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>Photo</span>
                              </button>
                            ) : (
                              <span className="text-gray-400 text-[11px]">No photo</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              act.status === 'Approved'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                : act.status === 'Pending'
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                                  : act.status === 'Under Review'
                                    ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                            }`}>
                              {act.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 font-bold text-emerald-600">
                            {act.points_awarded > 0 ? `+${act.points_awarded}` : '0'}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              onClick={() => handleOpenActivityReview(act)}
                              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs cursor-pointer transition-colors shadow-xs"
                            >
                              Review
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. USER MANAGEMENT */}
          {activeTab === 'users' && (
            <div className={`rounded-3xl border overflow-hidden ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
            }`}>
              <div className="p-6 border-b border-gray-200 dark:border-[#1E4336] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold font-['Outfit']">Registered Campus Members</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Directory of registered students and administrators stored in MySQL
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search name, department, role..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none ${
                      isDarkMode
                        ? 'bg-[#071B15] border-[#1E4336] text-white'
                        : 'bg-[#F8FAF7] border-gray-200 text-gray-900'
                    }`}
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-600'
                  }`}>
                    <tr>
                      <th className="py-3 px-5 font-semibold">User ID</th>
                      <th className="py-3 px-5 font-semibold">Full Name</th>
                      <th className="py-3 px-5 font-semibold">Email</th>
                      <th className="py-3 px-5 font-semibold">College</th>
                      <th className="py-3 px-5 font-semibold">Department</th>
                      <th className="py-3 px-5 font-semibold">Role</th>
                      <th className="py-3 px-5 font-semibold text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-[#1E4336]">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">Loading campus members from MySQL...</td>
                      </tr>
                    ) : filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">No users match this search criteria.</td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.user_id || u.id} className="hover:bg-teal-500/5 transition-colors">
                          <td className="py-3.5 px-5 font-mono text-gray-400">#{u.user_id || u.id}</td>
                          <td className="py-3.5 px-5 font-semibold text-gray-900 dark:text-white">
                            {u.full_name || u.name}
                          </td>
                          <td className="py-3.5 px-5 text-gray-600 dark:text-gray-300">{u.email}</td>
                          <td className="py-3.5 px-5 text-gray-500">{u.college || u.institution || '—'}</td>
                          <td className="py-3.5 px-5 text-gray-500">{u.department || 'General Campus'}</td>
                          <td className="py-3.5 px-5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              u.role === 'admin'
                                ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30'
                                : 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                            }`}>
                              {u.role || 'student'}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right font-extrabold text-emerald-600">
                            {u.points || 0} pts
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. REPORTS MANAGEMENT */}
          {activeTab === 'reports' && (
            <div className={`rounded-3xl border overflow-hidden ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
            }`}>
              <div className="p-6 border-b border-gray-200 dark:border-[#1E4336] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold font-['Outfit']">Campus Environmental Issue Reports</h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Track campus hazard reports, review evidence, and record institutional resolutions
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs">
                    {['All', 'Pending', 'Under Review', 'In Progress', 'Resolved', 'Rejected'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setReportStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-xl font-medium transition-colors cursor-pointer ${
                          reportStatusFilter === st
                            ? 'bg-teal-600 text-white'
                            : isDarkMode
                              ? 'bg-[#071B15] text-gray-400 hover:text-white'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search title, reference ID..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border focus:outline-none ${
                        isDarkMode
                          ? 'bg-[#071B15] border-[#1E4336] text-white'
                          : 'bg-[#F8FAF7] border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-600'
                  }`}>
                    <tr>
                      <th className="py-3 px-5 font-semibold">Reference ID</th>
                      <th className="py-3 px-5 font-semibold">Reporter</th>
                      <th className="py-3 px-5 font-semibold">Title & Category</th>
                      <th className="py-3 px-5 font-semibold">Location</th>
                      <th className="py-3 px-5 font-semibold">Observed Date</th>
                      <th className="py-3 px-5 font-semibold">Photo</th>
                      <th className="py-3 px-5 font-semibold">Status</th>
                      <th className="py-3 px-5 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-[#1E4336]">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400">Loading reports from MySQL...</td>
                      </tr>
                    ) : filteredReports.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-8 text-center text-gray-400">No issue reports matching this filter.</td>
                      </tr>
                    ) : (
                      filteredReports.map((rep) => (
                        <tr key={rep.report_id || rep.id} className="hover:bg-teal-500/5 transition-colors">
                          <td className="py-3.5 px-5 font-mono text-gray-400">{rep.reference_id || `#${rep.report_id}`}</td>
                          <td className="py-3.5 px-5">
                            <span className="font-semibold block">{rep.student_name || rep.full_name || `User #${rep.user_id}`}</span>
                            <span className="text-[11px] text-gray-400 block">{rep.college || rep.email || ''}</span>
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="font-semibold block text-gray-900 dark:text-white">{rep.title}</span>
                            <span className="text-[10px] text-teal-600 dark:text-teal-400 block">{rep.category}</span>
                          </td>
                          <td className="py-3.5 px-5 text-gray-500">{rep.location}</td>
                          <td className="py-3.5 px-5 text-gray-400 whitespace-nowrap">
                            {rep.date_observed ? String(rep.date_observed).slice(0, 10) : '—'}
                          </td>
                          <td className="py-3.5 px-5">
                            {rep.photo_url ? (
                              <button
                                onClick={() => setSelectedPhotoPreview(rep.photo_url)}
                                className="px-2 py-1 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 hover:bg-teal-500/25 border border-teal-500/30 flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>Evidence</span>
                              </button>
                            ) : (
                              <span className="text-gray-400 text-[11px]">No photo</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              rep.status === 'Resolved'
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                : rep.status === 'Pending'
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                                  : rep.status === 'In Progress'
                                    ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30'
                                    : rep.status === 'Under Review'
                                      ? 'bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border border-yellow-500/30'
                                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                            }`}>
                              {rep.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              onClick={() => handleOpenReportReview(rep)}
                              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs cursor-pointer transition-colors shadow-xs"
                            >
                              Action
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 5. CAMPAIGN MANAGEMENT */}
          {activeTab === 'campaigns' && (
            <CampaignManagementView isDarkMode={isDarkMode} />
          )}

          {/* 6. OVERVIEW ANALYTICS SUBPAGES (7 DEDICATED PAGES) */}
          {activeTab === 'analytics-waste' && (
            <WasteRecyclingAnalytics isDarkMode={isDarkMode} />
          )}

          {activeTab === 'analytics-carbon' && (
            <CarbonImpactAnalytics isDarkMode={isDarkMode} />
          )}

          {activeTab === 'analytics-water-energy' && (
            <WaterEnergyAnalytics isDarkMode={isDarkMode} />
          )}

          {activeTab === 'analytics-categories' && (
            <CategoryWiseImpact isDarkMode={isDarkMode} />
          )}

          {activeTab === 'analytics-participation' && (
            <CampusParticipation isDarkMode={isDarkMode} />
          )}

          {activeTab === 'analytics-campaigns' && (
            <CampaignPerformanceAnalytics isDarkMode={isDarkMode} />
          )}

          {activeTab === 'analytics-reports' && (
            <EnvironmentalReportsAnalytics isDarkMode={isDarkMode} />
          )}

          {/* 7. POINTS MANAGEMENT */}
          {activeTab === 'points' && (
            <PointsManagementView isDarkMode={isDarkMode} />
          )}

          {/* 8. AUDIT LOGS */}
          {activeTab === 'audit-logs' && (
            <AuditLogsView isDarkMode={isDarkMode} />
          )}
        </main>
      </div>

      {/* ========================================================================= */}
      {/* REVIEW & PHOTO MODALS */}
      {/* ========================================================================= */}
      {/* Activity Review Modal */}
      <AnimatePresence>
        {selectedActivity && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-xl rounded-3xl p-6 sm:p-7 border shadow-2xl ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-[#E2E8F0] text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-[#1E4336] mb-4">
                <div>
                  <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">
                    Activity #{selectedActivity.activity_id || selectedActivity.id}
                  </span>
                  <h3 className="text-lg font-bold font-['Outfit']">{selectedActivity.activity_name}</h3>
                </div>
                <button
                  onClick={() => setSelectedActivity(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#071B15] text-gray-500 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Activity Details Overview */}
              <div className="space-y-3 mb-4 text-xs">
                <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-[#071B15]' : 'bg-gray-50'} grid grid-cols-2 gap-2`}>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Category</span>
                    <span className="font-semibold">{selectedActivity.category_name}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Quantity</span>
                    <span className="font-semibold">{selectedActivity.quantity || '—'} {selectedActivity.unit || ''}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Activity Date</span>
                    <span className="font-semibold">{selectedActivity.activity_date ? String(selectedActivity.activity_date).slice(0, 10) : '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Location</span>
                    <span className="font-semibold">{selectedActivity.location || 'Campus'}</span>
                  </div>
                </div>

                {selectedActivity.statement && (
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase mb-1">Student Statement</span>
                    <p className={`p-2.5 rounded-xl border text-xs italic ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-gray-50 border-gray-200'
                    }`}>
                      &ldquo;{selectedActivity.statement}&rdquo;
                    </p>
                  </div>
                )}

                {selectedActivity.photo_url && (
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase mb-1">Photo Evidence</span>
                    <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-[#1E4336] max-h-48 bg-black/10">
                      <img
                        src={selectedActivity.photo_url}
                        alt="Activity Evidence"
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={() => setSelectedPhotoPreview(selectedActivity.photo_url)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Review Controls */}
              {actReviewError && (
                <div className="mb-3 p-2 rounded-xl bg-red-500/15 border border-red-500/30 text-rose-500 text-xs">
                  {actReviewError}
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-[#1E4336]">
                <div>
                  <label className="block text-xs font-semibold mb-1">Verification Decision *</label>
                  <select
                    value={actReviewStatus}
                    onChange={(e) => setActReviewStatus(e.target.value)}
                    className={`w-full px-3 py-2 text-xs rounded-xl border outline-none font-medium ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  >
                    <option value="Approved">Approved (Awards 40-100 Eco Points)</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                {actReviewStatus === 'Rejected' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Rejection Reason *</label>
                    <input
                      type="text"
                      placeholder="e.g. Unclear photograph, does not match quantity recorded."
                      value={actRejectionReason}
                      onChange={(e) => setActRejectionReason(e.target.value)}
                      className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">Administrator Review Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Verified by Campus Environmental Committee."
                    value={actAdminNote}
                    onChange={(e) => setActAdminNote(e.target.value)}
                    className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedActivity(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={actReviewLoading}
                    onClick={handleSaveActivityReview}
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    {actReviewLoading ? 'Saving...' : 'Save Decision in MySQL'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Action Modal */}
      <AnimatePresence>
        {selectedReport && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-xl rounded-3xl p-6 sm:p-7 border shadow-2xl ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-[#E2E8F0] text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-[#1E4336] mb-4">
                <div>
                  <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">
                    {selectedReport.reference_id || `#${selectedReport.report_id}`}
                  </span>
                  <h3 className="text-lg font-bold font-['Outfit']">{selectedReport.title}</h3>
                </div>
                <button
                  onClick={() => setSelectedReport(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#071B15] text-gray-500 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Report Details */}
              <div className="space-y-3 mb-4 text-xs">
                <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-[#071B15]' : 'bg-gray-50'} grid grid-cols-2 gap-2`}>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Category</span>
                    <span className="font-semibold">{selectedReport.category}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Location</span>
                    <span className="font-semibold">{selectedReport.location}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Date Observed</span>
                    <span className="font-semibold">{selectedReport.date_observed ? String(selectedReport.date_observed).slice(0, 10) : '—'}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase">Current Status</span>
                    <span className="font-semibold">{selectedReport.status}</span>
                  </div>
                </div>

                <div>
                  <span className="text-gray-400 block text-[10px] uppercase mb-1">Issue Description</span>
                  <p className={`p-2.5 rounded-xl border text-xs ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-gray-50 border-gray-200'
                  }`}>
                    {selectedReport.description}
                  </p>
                </div>

                {selectedReport.photo_url && (
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase mb-1">Attached Photo Evidence</span>
                    <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-[#1E4336] max-h-48 bg-black/10">
                      <img
                        src={selectedReport.photo_url}
                        alt="Report Evidence"
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={() => setSelectedPhotoPreview(selectedReport.photo_url)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Review Controls */}
              {repReviewError && (
                <div className="mb-3 p-2 rounded-xl bg-red-500/15 border border-red-500/30 text-rose-500 text-xs">
                  {repReviewError}
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-[#1E4336]">
                <div>
                  <label className="block text-xs font-semibold mb-1">Update Status *</label>
                  <select
                    value={repReviewStatus}
                    onChange={(e) => setRepReviewStatus(e.target.value)}
                    className={`w-full px-3 py-2 text-xs rounded-xl border outline-none font-medium ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  >
                    <option value="Under Review">Under Review</option>
                    <option value="In Progress">In Progress (Facilities dispatched)</option>
                    <option value="Resolved">Resolved (Hazard rectified)</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>

                {repReviewStatus === 'Resolved' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Resolution Note *</label>
                    <input
                      type="text"
                      placeholder="e.g. Facilities department cleared overflow and deployed additional recycle bins."
                      value={repResolutionNote}
                      onChange={(e) => setRepResolutionNote(e.target.value)}
                      className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                )}

                {repReviewStatus === 'Rejected' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Rejection Reason *</label>
                    <input
                      type="text"
                      placeholder="e.g. Duplicate issue already tracked in ticket ECO-REP-2026-0012."
                      value={repRejectionReason}
                      onChange={(e) => setRepRejectionReason(e.target.value)}
                      className={`w-full px-3 py-2 text-xs rounded-xl border outline-none ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedReport(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={repReviewLoading}
                    onClick={handleSaveReportReview}
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    {repReviewLoading ? 'Saving...' : 'Save Decision in MySQL'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Photo Lightbox */}
      <AnimatePresence>
        {selectedPhotoPreview && (
          <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative max-w-2xl w-full bg-black/60 rounded-3xl p-4 border border-white/20 shadow-2xl flex flex-col items-center"
            >
              <button
                onClick={() => setSelectedPhotoPreview(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="w-full max-h-[75vh] flex items-center justify-center overflow-hidden rounded-2xl mt-4">
                <img
                  src={selectedPhotoPreview}
                  alt="Evidence preview"
                  className="max-h-[75vh] w-auto object-contain rounded-xl"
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
