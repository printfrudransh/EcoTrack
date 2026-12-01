import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Eye,
  Layers,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Download,
  Check,
  X,
  FileText,
  User,
  ShieldAlert,
  ShieldCheck,
  Calendar,
  Sparkles,
  Award,
  Megaphone,
  Briefcase,
  History,
  Lock,
  Unlock,
  Edit,
  Mail,
  GraduationCap,
  Activity,
  BarChart2,
  PieChart,
  ArrowLeft,
  TrendingUp,
} from 'lucide-react';
import CampusBannerIllustration from './CampusBannerIllustration';
import {
  fetchAdminUserStatsApi,
  fetchAdminUsersApi,
  fetchUserProfileApi,
  fetchUserActivitiesApi,
  fetchUserActivityAnalyticsApi,
  fetchUserCampaignsApi,
  fetchUserPointsLedgerApi,
  fetchUserReportsApi,
  fetchUserAccountHistoryApi,
  updateUserStatusApi,
  updateUserDetailsApi,
} from '../../services/adminUsers';
import { resolveMediaUrl } from '../../config/api';

export default function UserManagementView({ isDarkMode = false }) {
  // Statistics State
  const [stats, setStats] = useState({
    totalStudents: 0,
    activeStudents: 0,
    newRegistrations: 0,
    suspendedAccounts: 0,
    studentsWithActivities: 0,
    verifiedContributors: 0,
    campaignParticipants: 0,
  });

  // Table Data State
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, pages: 1 });

  // Filter & Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All'); // 'All' | 'Active' | 'Suspended'
  const [selectedActivityFilter, setSelectedActivityFilter] = useState('all'); // 'all' | 'with_activities' | 'without_activities' | 'verified'
  const [sortBy, setSortBy] = useState('newest');

  // Extract Student ID from window.location.hash (#users/123 or #users?id=123)
  const extractStudentIdFromHash = () => {
    const hash = window.location.hash || '';
    const slashMatch = hash.match(/^#users\/(?:profile\/)?(\d+)/i);
    if (slashMatch) return parseInt(slashMatch[1], 10);
    const queryMatch = hash.match(/^#users\?[^#]*(?:id|studentId|userId)=(\d+)/i);
    if (queryMatch) return parseInt(queryMatch[1], 10);
    return null;
  };

  // Selected Student for Profile View
  const [selectedStudentId, setSelectedStudentId] = useState(() => extractStudentIdFromHash());
  const [profileData, setProfileData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileTab, setProfileTab] = useState('overview'); // 'overview' | 'activities' | 'campaigns' | 'points' | 'reports' | 'history'

  // Student Activity Analytics State (Module 4)
  const [studentAnalytics, setStudentAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [catDistributionFilter, setCatDistributionFilter] = useState('approved'); // 'all' | 'approved' | 'pending' | 'rejected'
  const [mostPerformedLimit, setMostPerformedLimit] = useState('top5'); // 'top5' | 'top10'
  const [analyticsTrendPeriod, setAnalyticsTrendPeriod] = useState('monthly'); // 'daily' | 'monthly'

  // Sub-data for Drawer Tabs
  const [studentActivities, setStudentActivities] = useState([]);
  const [studentCampaigns, setStudentCampaigns] = useState([]);
  const [studentLedger, setStudentLedger] = useState([]);
  const [studentPointsSummary, setStudentPointsSummary] = useState(null);
  const [selectedActivityDetail, setSelectedActivityDetail] = useState(null);
  const [studentReports, setStudentReports] = useState([]);
  const [studentHistory, setStudentHistory] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);

  // Modals for Account Actions
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendLoading, setSuspendLoading] = useState(false);

  const [editDeptModalOpen, setEditDeptModalOpen] = useState(false);
  const [newDepartment, setNewDepartment] = useState('');
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [actionErrorMsg, setActionErrorMsg] = useState('');

  // Predefined campus departments
  const campusDepartments = [
    'Computer Science & Engineering',
    'Electronics & Communication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Biotechnology',
    'Information Science',
    'Environmental Studies',
  ];

  // Navigation handlers: URL Hash synchronization
  const handleViewProfile = (userId) => {
    window.location.hash = `#users/${userId}`;
  };

  const handleBackToDirectory = () => {
    window.location.hash = '#users';
  };

  // 1. Load Summary KPI Statistics
  const loadStats = async () => {
    try {
      const res = await fetchAdminUserStatsApi();
      if (res.success && res.stats) {
        setStats(res.stats);
      }
    } catch (err) {
      console.error('Failed to load user stats:', err);
    }
  };

  // 2. Load Filtered Student Directory
  const loadUsers = async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminUsersApi({
        search: searchTerm,
        department: selectedDept,
        status: selectedStatus,
        activityFilter: selectedActivityFilter,
        sort: sortBy,
        page,
        limit: 15,
      });

      if (res.success) {
        setUsers(res.users || []);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      } else {
        setError(res.error || 'Failed to fetch student directory.');
      }
    } catch (err) {
      console.error('Failed to load students:', err);
      setError('Could not connect to database. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers(1);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchTerm, selectedDept, selectedStatus, selectedActivityFilter, sortBy]);

  // 3. Load Full Student Profile
  const openStudentProfile = async (userId) => {
    setSelectedStudentId(userId);
    setProfileLoading(true);
    setProfileError('');
    setProfileTab('overview');
    setActionSuccessMsg('');
    setActionErrorMsg('');

    try {
      const [res, analyticsRes] = await Promise.all([
        fetchUserProfileApi(userId),
        fetchUserActivityAnalyticsApi(userId),
      ]);

      if (res && res.success && res.profile) {
        setProfileData(res.profile);
        setNewDepartment(res.profile.department || '');
        setAdminNoteInput(res.profile.admin_notes || '');
        setProfileError('');
      } else {
        setProfileData(null);
        setProfileError(res?.error || `Student record #${userId} was not found.`);
      }

      if (analyticsRes && analyticsRes.success) {
        setStudentAnalytics(analyticsRes);
      } else {
        setStudentAnalytics(null);
      }
    } catch (err) {
      console.error('Failed to load profile or analytics:', err);
      setProfileData(null);
      setProfileError('Failed to load student profile. Please check your connection.');
    } finally {
      setProfileLoading(false);
    }
  };

  // Sync state with URL hash and browser back/forward buttons
  useEffect(() => {
    const syncFromHash = () => {
      const studentId = extractStudentIdFromHash();
      if (studentId) {
        openStudentProfile(studentId);
      } else {
        setSelectedStudentId(null);
        setProfileData(null);
        setProfileError('');
      }
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  // Load Tab Specific Data
  useEffect(() => {
    if (!selectedStudentId) return;

    const loadTabData = async () => {
      setTabLoading(true);
      try {
        if (profileTab === 'activities') {
          const res = await fetchUserActivitiesApi(selectedStudentId);
          if (res.success) setStudentActivities(res.activities || []);
        } else if (profileTab === 'campaigns') {
          const res = await fetchUserCampaignsApi(selectedStudentId);
          if (res.success) setStudentCampaigns(res.campaigns || []);
        } else if (profileTab === 'points') {
          const res = await fetchUserPointsLedgerApi(selectedStudentId);
          if (res.success) {
            setStudentLedger(res.transactions || []);
            setStudentPointsSummary({
              currentBalance: res.currentBalance || 0,
              lifetimeEarned: res.lifetimeEarned || 0,
              campaignBonuses: res.campaignBonuses || 0,
              manualAdjustments: res.manualAdjustments || 0,
              reversedPoints: res.reversedPoints || 0,
            });
          }
        } else if (profileTab === 'reports') {
          const res = await fetchUserReportsApi(selectedStudentId);
          if (res.success) setStudentReports(res.reports || []);
        } else if (profileTab === 'history') {
          const res = await fetchUserAccountHistoryApi(selectedStudentId);
          if (res.success) setStudentHistory(res.history || []);
        }
      } catch (err) {
        console.error('Failed to load tab data:', err);
      } finally {
        setTabLoading(false);
      }
    };

    loadTabData();
  }, [selectedStudentId, profileTab]);

  // Account Status Toggle (Suspend / Reactivate)
  const handleToggleStatus = async (newStatus) => {
    if (!profileData) return;
    if (newStatus === 'Suspended' && !suspendReason.trim()) {
      setActionErrorMsg('A valid reason is required to suspend a student account.');
      return;
    }

    setSuspendLoading(true);
    setActionErrorMsg('');
    setActionSuccessMsg('');

    try {
      const res = await updateUserStatusApi(profileData.user_id, {
        status: newStatus,
        reason: newStatus === 'Suspended' ? suspendReason.trim() : 'Account reactivated by administrator',
      });

      if (res.success) {
        setActionSuccessMsg(res.message);
        setSuspendModalOpen(false);
        setSuspendReason('');
        // Reload profile and directory
        await openStudentProfile(profileData.user_id);
        await loadUsers(pagination.page);
        await loadStats();
      } else {
        setActionErrorMsg(res.error || 'Failed to update account status.');
      }
    } catch (err) {
      setActionErrorMsg('Network error updating account status.');
    } finally {
      setSuspendLoading(false);
    }
  };

  // Update Department & Admin Notes
  const handleSaveDetails = async () => {
    if (!profileData) return;
    setActionLoading(true);
    setActionErrorMsg('');
    setActionSuccessMsg('');

    try {
      const res = await updateUserDetailsApi(profileData.user_id, {
        department: newDepartment,
        adminNotes: adminNoteInput,
      });

      if (res.success) {
        setActionSuccessMsg('Student record updated successfully.');
        setEditDeptModalOpen(false);
        await openStudentProfile(profileData.user_id);
        await loadUsers(pagination.page);
      } else {
        setActionErrorMsg(res.error || 'Failed to update record.');
      }
    } catch (err) {
      setActionErrorMsg('Network error saving details.');
    } finally {
      setActionLoading(false);
    }
  };

  // CSV Export of Filtered Students
  const exportStudentsCsv = () => {
    if (users.length === 0) return;
    const headers = ['Student ID', 'Full Name', 'Email', 'Department', 'Status', 'Points', 'Submissions', 'Approved', 'Registered Date'];
    const rows = users.map(u => [
      `"${u.student_id || ''}"`,
      `"${u.full_name || ''}"`,
      `"${u.email || ''}"`,
      `"${u.department || ''}"`,
      `"${u.account_status || 'Active'}"`,
      u.eco_points || 0,
      u.total_submissions || 0,
      u.approved_activities || 0,
      `"${new Date(u.created_at).toLocaleDateString()}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ecotrack_students_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {!selectedStudentId ? (
        <>
          {/* ========================================================================= */}
          {/* 1. TOP HEADER BANNER MATCHING BOTANICAL DESIGN                            */}
          {/* ========================================================================= */}
      <div className={`relative overflow-hidden rounded-3xl border shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Campus Directory
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] tracking-tight text-[#172B22] dark:text-white">
            User Management
          </h1>
          <p className="text-xs sm:text-sm text-[#526359] dark:text-gray-300 mt-1">
            Manage student accounts, monitor participation and view campus sustainability contributions.
          </p>
        </div>

        {/* Botanical Vector Art Illustration */}
        <div className="w-full md:w-auto self-end md:self-center shrink-0">
          <CampusBannerIllustration />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. TOP 7 KPI STATISTIC CARDS (Clickable Filtering)                        */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
        {/* 1. Total Students */}
        <button
          onClick={() => { setSelectedStatus('All'); setSelectedActivityFilter('all'); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedStatus === 'All' && selectedActivityFilter === 'all'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0B231B]'
              : 'hover:shadow-md'
          } ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Total Students</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-['Outfit'] text-[#172B22] dark:text-white">
            {stats.totalStudents}
          </div>
        </button>

        {/* 2. Active Students */}
        <button
          onClick={() => { setSelectedStatus('Active'); setSelectedActivityFilter('all'); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedStatus === 'Active'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0B231B]'
              : 'hover:shadow-md'
          } ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Active</span>
            <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-['Outfit'] text-teal-600 dark:text-teal-400">
            {stats.activeStudents}
          </div>
        </button>

        {/* 3. New Registrations */}
        <button
          onClick={() => { setSortBy('newest'); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer hover:shadow-md ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">New (30d)</span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-['Outfit'] text-blue-600 dark:text-blue-400">
            {stats.newRegistrations}
          </div>
        </button>

        {/* 4. Suspended Accounts */}
        <button
          onClick={() => { setSelectedStatus('Suspended'); setSelectedActivityFilter('all'); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedStatus === 'Suspended'
              ? 'ring-2 ring-rose-500 bg-white dark:bg-[#0B231B]'
              : 'hover:shadow-md'
          } ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Suspended</span>
            <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-['Outfit'] text-rose-600 dark:text-rose-400">
            {stats.suspendedAccounts}
          </div>
        </button>

        {/* 5. Students With Activities */}
        <button
          onClick={() => { setSelectedActivityFilter('with_activities'); setSelectedStatus('All'); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedActivityFilter === 'with_activities'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0B231B]'
              : 'hover:shadow-md'
          } ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">With Activities</span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-['Outfit'] text-amber-600 dark:text-amber-400">
            {stats.studentsWithActivities}
          </div>
        </button>

        {/* 6. Verified Contributors */}
        <button
          onClick={() => { setSelectedActivityFilter('verified'); setSelectedStatus('All'); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
            selectedActivityFilter === 'verified'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0B231B]'
              : 'hover:shadow-md'
          } ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Verified</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-['Outfit'] text-emerald-600 dark:text-emerald-400">
            {stats.verifiedContributors}
          </div>
        </button>

        {/* 7. Campaign Participants */}
        <button
          onClick={() => { setSortBy('highest_points'); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer hover:shadow-md ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Campaign Volunteers</span>
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-['Outfit'] text-purple-600 dark:text-purple-400">
            {stats.campaignParticipants}
          </div>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 3. SEARCH & FILTER TOOLBAR                                                */}
      {/* ========================================================================= */}
      <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        {/* Left: Search input */}
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by student name, ID (USN), email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full pl-9 pr-4 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors ${
              isDarkMode
                ? 'bg-[#071B15] border-[#1E4336] text-white placeholder-gray-500'
                : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-900 placeholder-gray-400'
            }`}
          />
        </div>

        {/* Right: Filters & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Department Filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className={`px-3 py-2 text-xs rounded-xl border focus:outline-none cursor-pointer ${
              isDarkMode
                ? 'bg-[#071B15] border-[#1E4336] text-gray-300'
                : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
            }`}
          >
            <option value="All">All Departments</option>
            {campusDepartments.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          {/* Account Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className={`px-3 py-2 text-xs rounded-xl border focus:outline-none cursor-pointer ${
              isDarkMode
                ? 'bg-[#071B15] border-[#1E4336] text-gray-300'
                : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
            }`}
          >
            <option value="All">All Status</option>
            <option value="Active">Active Only</option>
            <option value="Suspended">Suspended Only</option>
          </select>

          {/* Activity Submissions Filter */}
          <select
            value={selectedActivityFilter}
            onChange={(e) => setSelectedActivityFilter(e.target.value)}
            className={`px-3 py-2 text-xs rounded-xl border focus:outline-none cursor-pointer ${
              isDarkMode
                ? 'bg-[#071B15] border-[#1E4336] text-gray-300'
                : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
            }`}
          >
            <option value="all">All Participation</option>
            <option value="with_activities">With Activities</option>
            <option value="without_activities">Without Activities</option>
            <option value="verified">Verified Contributors</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className={`px-3 py-2 text-xs rounded-xl border focus:outline-none cursor-pointer ${
              isDarkMode
                ? 'bg-[#071B15] border-[#1E4336] text-gray-300'
                : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
            }`}
          >
            <option value="newest">Newest Registration</option>
            <option value="oldest">Oldest Registration</option>
            <option value="highest_points">Highest Eco Points</option>
            <option value="lowest_points">Lowest Eco Points</option>
            <option value="most_approved">Most Approved Activities</option>
            <option value="recent_activity">Most Recent Activity</option>
          </select>

          {/* Clear Filters */}
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedDept('All');
              setSelectedStatus('All');
              setSelectedActivityFilter('all');
              setSortBy('newest');
            }}
            className={`p-2 rounded-xl border text-xs font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer ${
              isDarkMode ? 'border-[#1E4336] text-gray-400' : 'border-gray-200 text-gray-600'
            }`}
            title="Reset All Filters"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Export to CSV */}
          <button
            onClick={exportStudentsCsv}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. STUDENT DIRECTORY TABLE                                                */}
      {/* ========================================================================= */}
      <div className={`rounded-3xl border overflow-hidden shadow-xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className={`border-b ${
              isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'
            }`}>
              <tr>
                <th className="py-3.5 px-4 font-semibold">Student ID</th>
                <th className="py-3.5 px-4 font-semibold">Student</th>
                <th className="py-3.5 px-4 font-semibold">Department</th>
                <th className="py-3.5 px-4 font-semibold">Joined</th>
                <th className="py-3.5 px-4 font-semibold text-center">Submissions</th>
                <th className="py-3.5 px-4 font-semibold text-center">Approved</th>
                <th className="py-3.5 px-4 font-semibold text-right">Eco Points</th>
                <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading campus student directory from MySQL...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-rose-500">
                    <div className="flex flex-col items-center gap-2">
                      <AlertTriangle className="w-6 h-6" />
                      <span>{error}</span>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-2">
                      <Users className="w-8 h-8 text-gray-300 dark:text-gray-600" />
                      <span className="font-semibold text-sm">
                        {(!searchTerm && deptFilter === 'All' && statusFilter === 'All')
                          ? 'No students have registered yet.'
                          : 'No student records match this criteria.'}
                      </span>
                      <p className="text-xs text-gray-500">
                        {(!searchTerm && deptFilter === 'All' && statusFilter === 'All')
                          ? 'Newly registered students will appear here automatically.'
                          : 'Try clearing filters or search term.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const initials = (u.full_name || 'Student')
                    .split(' ')
                    .map(n => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();

                  const isSuspended = u.account_status === 'Suspended';

                  return (
                    <tr
                      key={u.user_id}
                      className={`hover:bg-emerald-500/5 transition-colors ${
                        isSuspended ? 'bg-rose-500/5' : ''
                      }`}
                    >
                      {/* Student ID (USN) */}
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-500 dark:text-gray-400">
                        {u.student_id || '-'}
                      </td>

                      {/* Student Avatar & Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                            {initials}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-[#172B22] dark:text-white leading-snug">
                              {u.full_name}
                            </span>
                            <span className="text-[11px] text-gray-400">
                              {u.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Department */}
                      <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
                          {u.department || 'General Campus'}
                        </span>
                      </td>

                      {/* Joined Date */}
                      <td className="py-3.5 px-4 text-gray-500 text-[11px]">
                        {new Date(u.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      {/* Submissions */}
                      <td className="py-3.5 px-4 text-center font-semibold text-gray-700 dark:text-gray-300">
                        {u.total_submissions}
                      </td>

                      {/* Approved */}
                      <td className="py-3.5 px-4 text-center font-bold text-emerald-600 dark:text-emerald-400">
                        {u.approved_activities}
                      </td>

                      {/* Eco Points */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <Sparkles className="w-3 h-3 text-emerald-500" />
                          <span>{u.eco_points} pts</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                          isSuspended
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {isSuspended ? (
                            <>
                              <Lock className="w-2.5 h-2.5" />
                              <span>Suspended</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              <span>Active</span>
                            </>
                          )}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleViewProfile(u.user_id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
                        >
                          <span>View Profile</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {pagination.pages > 1 && (
          <div className={`p-4 border-t flex items-center justify-between text-xs ${
            isDarkMode ? 'border-[#1E4336] text-gray-400' : 'border-[#DCEBDD] text-gray-600'
          }`}>
            <span>Showing {users.length} of {pagination.total} registered campus students</span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={pagination.page <= 1}
                onClick={() => loadUsers(pagination.page - 1)}
                className="px-3 py-1.5 rounded-lg border disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Previous
              </button>
              <span className="px-2 font-bold">{pagination.page} / {pagination.pages}</span>
              <button
                disabled={pagination.page >= pagination.pages}
                onClick={() => loadUsers(pagination.page + 1)}
                className="px-3 py-1.5 rounded-lg border disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      </>
      ) : (
        /* ========================================================================= */
        /* 5. DEDICATED STUDENT PROFILE VIEW (When selectedStudentId is present)      */
        /* ========================================================================= */
        <div className="w-full flex flex-col gap-6">
          {/* Top Bar with Back Button & Breadcrumbs */}
          <div className="flex items-center justify-between gap-4">
            <button
              onClick={handleBackToDirectory}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                isDarkMode
                  ? 'bg-[#0B231B] border-[#1E4336] text-emerald-400 hover:bg-[#122E23]'
                  : 'bg-white border-[#DCEBDD] text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to User Management</span>
            </button>

            <div className="text-xs text-gray-400 hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={handleBackToDirectory}
                className="hover:underline cursor-pointer text-gray-500 dark:text-gray-400"
              >
                User Management
              </button>
              <span>/</span>
              <span className="font-semibold text-gray-700 dark:text-gray-200">
                {profileData?.full_name ? `Profile: ${profileData.full_name}` : `Student #${selectedStudentId}`}
              </span>
            </div>
          </div>

          {/* Profile Loading State */}
          {profileLoading && (
            <div className={`p-16 rounded-3xl border flex flex-col items-center justify-center gap-3 shadow-sm ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
            }`}>
              <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Loading student profile...</span>
            </div>
          )}

          {/* Profile Error State */}
          {!profileLoading && profileError && (
            <div className="p-8 rounded-3xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/20 text-center flex flex-col items-center gap-4">
              <AlertTriangle className="w-10 h-10 text-rose-500" />
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">Student Record Not Found</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto">{profileError}</p>
              </div>
              <button
                onClick={handleBackToDirectory}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to User Management</span>
              </button>
            </div>
          )}

          {/* Profile Data Loaded Successfully */}
          {!profileLoading && !profileError && profileData && (
            <div className={`w-full rounded-3xl border shadow-xl flex flex-col overflow-hidden ${
              isDarkMode ? 'bg-[#0B231B] text-white border-[#1E4336]' : 'bg-white text-gray-900 border-[#DCEBDD]'
            }`}>
              {/* Profile Header */}
              <div className={`p-6 sm:p-8 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-gray-200'
              }`}>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-extrabold text-lg flex items-center justify-center shadow-md shrink-0">
                    {(profileData.full_name || '').split(' ').filter(Boolean).map(n => n[0]).slice(0, 2).join('').toUpperCase() || 'ST'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-bold font-['Outfit']">{profileData.full_name}</h2>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        profileData.account_status === 'Suspended'
                          ? 'bg-rose-500/15 text-rose-600 border border-rose-500/30'
                          : 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/30'
                      }`}>
                        {profileData.account_status || 'Active'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 text-xs text-gray-400 mt-1 flex-wrap">
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {profileData.student_id ? `USN: ${profileData.student_id}` : `ID: #${profileData.user_id}`}
                      </span>
                      <span>&bull;</span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-gray-400" />
                        <span>{profileData.email}</span>
                      </span>
                      <span>&bull;</span>
                      <span>{profileData.department || 'General Campus'}</span>
                      <span>&bull;</span>
                      <span>{profileData.college || 'EcoTrack Campus'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditDeptModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-300 dark:border-[#1E4336] text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Dept / Notes</span>
                  </button>
                  {profileData.account_status === 'Suspended' ? (
                    <button
                      onClick={() => handleToggleStatus('Active')}
                      disabled={suspendLoading}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Reactivate</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setSuspendModalOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Suspend</span>
                    </button>
                  )}
                </div>
              </div>

                  {/* Feedback Notifications */}
                  {actionSuccessMsg && (
                    <div className="mx-6 mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>{actionSuccessMsg}</span>
                    </div>
                  )}

                  {actionErrorMsg && (
                    <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                      <span>{actionErrorMsg}</span>
                    </div>
                  )}

                  {/* Drawer Tabs */}
                  <div className={`px-6 border-b flex gap-4 text-xs font-semibold overflow-x-auto ${
                    isDarkMode ? 'border-[#1E4336]' : 'border-gray-200'
                  }`}>
                    {[
                      { id: 'overview', label: 'Overview', icon: User },
                      { id: 'activities', label: `Activities (${profileData.stats.total_activities})`, icon: Layers },
                      { id: 'campaigns', label: `Campaigns (${profileData.stats.campaigns_count})`, icon: Megaphone },
                      { id: 'points', label: 'Points Ledger', icon: Sparkles },
                      { id: 'reports', label: `Reports (${profileData.stats.reports_count})`, icon: AlertTriangle },
                      { id: 'history', label: 'Account History', icon: History },
                    ].map(t => (
                      <button
                        key={t.id}
                        onClick={() => setProfileTab(t.id)}
                        className={`py-3 flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                          profileTab === t.id
                            ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                            : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                        }`}
                      >
                        <t.icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Drawer Tab Content */}
                  <div className="p-6 flex-1 flex flex-col gap-6">
                    {/* 1. OVERVIEW TAB */}
                    {profileTab === 'overview' && (
                      <div className="flex flex-col gap-6">
                        {/* 7 Student Contribution Overview Cards (Section 5.B) */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                          {/* 1. Total Eco Points */}
                          <div className={`p-3 rounded-2xl border ${
                            isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                          }`}>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Eco Points</span>
                            <div className="text-lg font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400 mt-0.5">
                              {profileData.stats.total_points}
                            </div>
                            <span className="text-[9px] text-gray-400">Verified</span>
                          </div>

                          {/* 2. Total Activities */}
                          <div className={`p-3 rounded-2xl border ${
                            isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                          }`}>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Submitted</span>
                            <div className="text-lg font-black font-['Outfit'] text-gray-800 dark:text-white mt-0.5">
                              {profileData.stats.total_activities}
                            </div>
                            <span className="text-[9px] text-gray-400">Total Acts</span>
                          </div>

                          {/* 3. Approved Activities */}
                          <div className={`p-3 rounded-2xl border ${
                            isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                          }`}>
                            <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider block">Approved</span>
                            <div className="text-lg font-black font-['Outfit'] text-teal-600 dark:text-teal-400 mt-0.5">
                              {profileData.stats.approved_activities}
                            </div>
                            <span className="text-[9px] text-teal-600/70">Verified</span>
                          </div>

                          {/* 4. Pending Activities */}
                          <div className={`p-3 rounded-2xl border ${
                            isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                          }`}>
                            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider block">Pending</span>
                            <div className="text-lg font-black font-['Outfit'] text-amber-500 mt-0.5">
                              {profileData.stats.pending_activities}
                            </div>
                            <span className="text-[9px] text-amber-500/70">In Review</span>
                          </div>

                          {/* 5. Rejected Activities */}
                          <div className={`p-3 rounded-2xl border ${
                            isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                          }`}>
                            <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block">Rejected</span>
                            <div className="text-lg font-black font-['Outfit'] text-rose-500 mt-0.5">
                              {profileData.stats.rejected_activities}
                            </div>
                            <span className="text-[9px] text-rose-500/70">Declined</span>
                          </div>

                          {/* 6. Campaigns Participated */}
                          <div className={`p-3 rounded-2xl border ${
                            isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                          }`}>
                            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block">Campaigns</span>
                            <div className="text-lg font-black font-['Outfit'] text-indigo-500 mt-0.5">
                              {profileData.stats.campaigns_count}
                            </div>
                            <span className="text-[9px] text-indigo-500/70">Joined</span>
                          </div>

                          {/* 7. Reports Submitted */}
                          <div className={`p-3 rounded-2xl border ${
                            isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                          }`}>
                            <span className="text-[10px] font-bold text-sky-500 uppercase tracking-wider block">Reports</span>
                            <div className="text-lg font-black font-['Outfit'] text-sky-500 mt-0.5">
                              {profileData.stats.reports_count}
                            </div>
                            <span className="text-[9px] text-sky-500/70">Logged</span>
                          </div>
                        </div>

                        {/* ========================================================================= */}
                        {/* STUDENT ACTIVITY INSIGHTS SECTION (MODULE 4)                              */}
                        {/* ========================================================================= */}
                        <div className={`p-5 rounded-3xl border flex flex-col gap-5 ${
                          isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
                        }`}>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100 dark:border-gray-800">
                            <div>
                              <div className="flex items-center gap-2">
                                <Activity className="w-4 h-4 text-emerald-600" />
                                <h3 className="font-extrabold text-sm font-['Outfit'] text-[#172B22] dark:text-white">
                                  Student Activity Insights
                                </h3>
                              </div>
                              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                                Understand the student's sustainability participation and environmental contributions.
                              </p>
                            </div>
                            <span className="self-start sm:self-center text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                              Verified Analytics
                            </span>
                          </div>

                          {!studentAnalytics || !studentAnalytics.hasData ? (
                            <div className="py-8 text-center text-xs text-gray-400">
                              <Activity className="w-8 h-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                              <span className="font-bold text-gray-700 dark:text-gray-300 block">No Activities Submitted Yet</span>
                              <p className="text-[11px] text-gray-500 mt-0.5">This student has not yet submitted sustainability activities for verification.</p>
                            </div>
                          ) : (
                            <>
                              {/* 2 Doughnut Charts Grid */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Doughnut Chart 1: Activity Category Distribution */}
                                <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                                  isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'
                                }`}>
                                  <div className="flex items-center justify-between mb-3">
                                    <span className="font-bold text-xs text-[#172B22] dark:text-white">
                                      Category Distribution
                                    </span>
                                    <select
                                      value={catDistributionFilter}
                                      onChange={(e) => setCatDistributionFilter(e.target.value)}
                                      className="text-[10px] font-semibold px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#071B15] cursor-pointer"
                                    >
                                      <option value="approved">Approved Activities</option>
                                      <option value="all">All Submitted Activities</option>
                                      <option value="pending">Pending Activities</option>
                                      <option value="rejected">Rejected Activities</option>
                                    </select>
                                  </div>

                                  {(() => {
                                    const cats = studentAnalytics.categoryDistribution || [];
                                    const totalForFilter = cats.reduce((sum, c) => {
                                      const val = catDistributionFilter === 'approved' ? c.approvedCount :
                                                  catDistributionFilter === 'pending' ? c.pendingCount :
                                                  catDistributionFilter === 'rejected' ? c.rejectedCount : c.totalSubmitted;
                                      return sum + val;
                                    }, 0);

                                    let currentDeg = 0;
                                    const circumference = 2 * Math.PI * 36;
                                    const slices = cats.map(c => {
                                      const val = catDistributionFilter === 'approved' ? c.approvedCount :
                                                  catDistributionFilter === 'pending' ? c.pendingCount :
                                                  catDistributionFilter === 'rejected' ? c.rejectedCount : c.totalSubmitted;
                                      const pct = totalForFilter > 0 ? (val / totalForFilter) * 100 : 0;
                                      const deg = (pct / 100) * 360;
                                      const start = currentDeg;
                                      currentDeg += deg;
                                      return {
                                        ...c,
                                        count: val,
                                        percentage: Math.round(pct),
                                        startDeg: start,
                                        deg,
                                      };
                                    });

                                    return (
                                      <div className="flex flex-col sm:flex-row items-center gap-4">
                                        {/* SVG Doughnut */}
                                        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                                          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                            <circle
                                              cx="50"
                                              cy="50"
                                              r="36"
                                              fill="transparent"
                                              stroke={isDarkMode ? '#0E2D22' : '#E2E8F0'}
                                              strokeWidth="12"
                                            />
                                            {totalForFilter > 0 && slices.map((s, idx) => {
                                              if (s.count === 0) return null;
                                              const strokeDasharray = `${(s.deg / 360) * circumference} ${circumference}`;
                                              const strokeDashoffset = -((s.startDeg / 360) * circumference);
                                              return (
                                                <circle
                                                  key={idx}
                                                  cx="50"
                                                  cy="50"
                                                  r="36"
                                                  fill="transparent"
                                                  stroke={s.color}
                                                  strokeWidth="12"
                                                  strokeDasharray={strokeDasharray}
                                                  strokeDashoffset={strokeDashoffset}
                                                  className="transition-all duration-300"
                                                />
                                              );
                                            })}
                                          </svg>
                                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                            <span className="text-xl font-black font-['Outfit']">{totalForFilter}</span>
                                            <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">{catDistributionFilter}</span>
                                          </div>
                                        </div>

                                        {/* Legend List */}
                                        <div className="space-y-1.5 flex-1 w-full text-xs">
                                          {slices.map((c, idx) => (
                                            <div key={idx} className="flex items-center justify-between text-[11px] py-0.5">
                                              <div className="flex items-center gap-1.5 truncate">
                                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                                                <span className="text-gray-700 dark:text-gray-300 truncate">{c.category}</span>
                                              </div>
                                              <div className="flex items-center gap-2 shrink-0">
                                                <span className="font-bold">{c.count}</span>
                                                <span className="text-gray-400 text-[10px] w-7 text-right">{c.percentage}%</span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>

                                {/* Doughnut Chart 2: Most Performed Activities */}
                                <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                                  isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'
                                }`}>
                                  <div className="flex items-center justify-between mb-3">
                                    <span className="font-bold text-xs text-[#172B22] dark:text-white">
                                      Most Performed Activities
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setMostPerformedLimit('top5')}
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                                          mostPerformedLimit === 'top5'
                                            ? 'bg-emerald-600 text-white'
                                            : 'text-gray-500 hover:text-black dark:hover:text-white'
                                        }`}
                                      >
                                        Top 5
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setMostPerformedLimit('top10')}
                                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                                          mostPerformedLimit === 'top10'
                                            ? 'bg-emerald-600 text-white'
                                            : 'text-gray-500 hover:text-black dark:hover:text-white'
                                        }`}
                                      >
                                        Top 10
                                      </button>
                                    </div>
                                  </div>

                                  {(() => {
                                    const actsList = mostPerformedLimit === 'top5'
                                      ? studentAnalytics.mostPerformedActivities?.top5 || []
                                      : studentAnalytics.mostPerformedActivities?.top10 || [];

                                    const totalActs = actsList.reduce((sum, a) => sum + a.total, 0);
                                    let currentDeg = 0;
                                    const circumference = 2 * Math.PI * 36;
                                    const slices = actsList.map(a => {
                                      const deg = totalActs > 0 ? (a.total / totalActs) * 360 : 0;
                                      const start = currentDeg;
                                      currentDeg += deg;
                                      return {
                                        ...a,
                                        startDeg: start,
                                        deg,
                                      };
                                    });

                                    return (
                                      <div className="flex flex-col sm:flex-row items-center gap-4">
                                        {/* SVG Doughnut */}
                                        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                                          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                            <circle
                                              cx="50"
                                              cy="50"
                                              r="36"
                                              fill="transparent"
                                              stroke={isDarkMode ? '#0E2D22' : '#E2E8F0'}
                                              strokeWidth="12"
                                            />
                                            {totalActs > 0 && slices.map((s, idx) => {
                                              if (s.total === 0) return null;
                                              const strokeDasharray = `${(s.deg / 360) * circumference} ${circumference}`;
                                              const strokeDashoffset = -((s.startDeg / 360) * circumference);
                                              return (
                                                <circle
                                                  key={idx}
                                                  cx="50"
                                                  cy="50"
                                                  r="36"
                                                  fill="transparent"
                                                  stroke={s.color}
                                                  strokeWidth="12"
                                                  strokeDasharray={strokeDasharray}
                                                  strokeDashoffset={strokeDashoffset}
                                                  className="transition-all duration-300"
                                                />
                                              );
                                            })}
                                          </svg>
                                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                            <span className="text-xl font-black font-['Outfit']">{totalActs}</span>
                                            <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold">Total</span>
                                          </div>
                                        </div>

                                        {/* Legend List */}
                                        <div className="space-y-1 flex-1 w-full text-xs max-h-36 overflow-y-auto">
                                          {slices.map((a, idx) => (
                                            <div key={idx} className="flex items-center justify-between text-[11px] py-0.5">
                                              <div className="flex items-center gap-1.5 truncate">
                                                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: a.color }} />
                                                <span className="text-gray-700 dark:text-gray-300 truncate">{a.name}</span>
                                              </div>
                                              <div className="flex items-center gap-2 shrink-0">
                                                <span className="font-bold">{a.total}</span>
                                                <span className="text-gray-400 text-[10px] w-7 text-right">{a.percentage}%</span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>

                              {/* Activity Contribution Summary Cards (Section 11.3) */}
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                                <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'}`}>
                                  <span className="text-gray-400 text-[10px] block">Most Active Category</span>
                                  <span className="font-bold text-gray-800 dark:text-white truncate block mt-0.5">
                                    {studentAnalytics.summary?.mostActiveCategory || 'N/A'}
                                  </span>
                                </div>

                                <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'}`}>
                                  <span className="text-gray-400 text-[10px] block">Most Performed Activity</span>
                                  <span className="font-bold text-emerald-600 dark:text-emerald-400 truncate block mt-0.5">
                                    {studentAnalytics.summary?.mostPerformedActivity || 'N/A'}
                                  </span>
                                </div>

                                <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'}`}>
                                  <span className="text-gray-400 text-[10px] block">Total Verified Points</span>
                                  <span className="font-black text-emerald-600 dark:text-emerald-400 block mt-0.5">
                                    {studentAnalytics.summary?.totalVerifiedEcoPoints || 0} pts
                                  </span>
                                </div>

                                <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'}`}>
                                  <span className="text-gray-400 text-[10px] block">Last Activity Date</span>
                                  <span className="font-semibold text-gray-700 dark:text-gray-300 block mt-0.5">
                                    {studentAnalytics.summary?.lastActivityDate ? new Date(studentAnalytics.summary.lastActivityDate).toLocaleDateString() : 'None'}
                                  </span>
                                </div>
                              </div>

                              {/* Activity Trend Over Time (Section 11.4) */}
                              <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'}`}>
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-1.5">
                                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                                    <span className="font-bold text-xs">Activity Trend Over Time</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setAnalyticsTrendPeriod('daily')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        analyticsTrendPeriod === 'daily' ? 'bg-emerald-600 text-white' : 'text-gray-500 hover:text-black dark:hover:text-white'
                                      }`}
                                    >
                                      Daily (14d)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setAnalyticsTrendPeriod('monthly')}
                                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                                        analyticsTrendPeriod === 'monthly' ? 'bg-emerald-600 text-white' : 'text-gray-500 hover:text-black dark:hover:text-white'
                                      }`}
                                    >
                                      Monthly
                                    </button>
                                  </div>
                                </div>

                                {(() => {
                                  const trendData = analyticsTrendPeriod === 'daily'
                                    ? studentAnalytics.trends?.daily || []
                                    : studentAnalytics.trends?.monthly || [];

                                  const maxVal = Math.max(...trendData.map(d => d.submitted), 5);

                                  return (
                                    <div className="h-28 flex items-end justify-between gap-1 pt-2">
                                      {trendData.map((d, idx) => {
                                        const subPct = Math.min(100, Math.max(8, Math.round((d.submitted / maxVal) * 100)));
                                        const appPct = Math.min(100, Math.max(0, Math.round((d.approved / maxVal) * 100)));
                                        return (
                                          <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
                                            <div className="w-full flex items-end justify-center gap-0.5 h-20">
                                              <div
                                                style={{ height: `${subPct}%` }}
                                                className="w-2 sm:w-2.5 rounded-t bg-emerald-300 dark:bg-emerald-800"
                                                title={`Submitted: ${d.submitted}`}
                                              />
                                              <div
                                                style={{ height: `${appPct}%` }}
                                                className="w-2 sm:w-2.5 rounded-t bg-emerald-600"
                                                title={`Approved: ${d.approved}`}
                                              />
                                            </div>
                                            <span className="text-[9px] text-gray-400 truncate max-w-[28px]">{d.label}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  );
                                })()}
                                <div className="flex items-center justify-end gap-3 mt-2 text-[10px] text-gray-400">
                                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-300 dark:bg-emerald-800" /> Submitted</span>
                                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-600" /> Approved</span>
                                </div>
                              </div>
                            </>
                          )}
                        </div>

                        {/* Student Details Card */}
                        <div className={`p-5 rounded-2xl border flex flex-col gap-3 text-xs ${
                          isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                        }`}>
                          <h3 className="font-bold text-sm text-[#172B22] dark:text-white flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-emerald-600" />
                            <span>Academic Profile</span>
                          </h3>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                            <div>
                              <span className="text-gray-400 block text-[11px]">College</span>
                              <span className="font-semibold">{profileData.college}</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block text-[11px]">Department</span>
                              <span className="font-semibold">{profileData.department || 'General Campus'}</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block text-[11px]">Registered Email</span>
                              <span className="font-semibold">{profileData.email}</span>
                            </div>
                            <div>
                              <span className="text-gray-400 block text-[11px]">Member Since</span>
                              <span className="font-semibold">
                                {new Date(profileData.created_at).toLocaleDateString('en-US', {
                                  month: 'long',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400 block text-[11px]">Last Activity</span>
                              <span className="font-semibold">
                                {profileData.last_activity_date
                                  ? new Date(profileData.last_activity_date).toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                    })
                                  : 'No activity yet'}
                              </span>
                            </div>
                          </div>

                          {profileData.admin_notes && (
                            <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-800">
                              <span className="text-gray-400 block text-[11px]">Internal Administrative Notes</span>
                              <p className="mt-1 font-mono text-[11px] text-gray-700 dark:text-gray-300">
                                {profileData.admin_notes}
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Account Actions Bar */}
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            onClick={() => setEditDeptModalOpen(true)}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 dark:border-[#1E4336] text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit Department / Notes</span>
                          </button>

                          {profileData.account_status === 'Suspended' ? (
                            <button
                              onClick={() => handleToggleStatus('Active')}
                              disabled={suspendLoading}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Reactivate Student Account</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => setSuspendModalOpen(true)}
                              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Suspend Account</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 2. ACTIVITIES TAB */}
                    {profileTab === 'activities' && (
                      <div className="flex flex-col gap-3">
                        {tabLoading ? (
                          <div className="py-8 text-center text-xs text-gray-400">Loading student activity history...</div>
                        ) : studentActivities.length === 0 ? (
                          <div className="py-8 text-center text-xs text-gray-400">No activities submitted yet.</div>
                        ) : (
                          <div className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                            {studentActivities.map(act => (
                              <div
                                key={act.activity_id}
                                onClick={() => setSelectedActivityDetail(act)}
                                className="py-3 px-2 rounded-xl hover:bg-gray-50 dark:hover:bg-[#0E2D22]/60 flex items-start justify-between gap-3 text-xs cursor-pointer transition-colors"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-gray-400">ACT{String(act.activity_id).padStart(3, '0')}</span>
                                    <span className="font-bold text-gray-800 dark:text-gray-200">{act.activity_name}</span>
                                    <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${
                                      act.status === 'Approved' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' :
                                      act.status === 'Rejected' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300' :
                                      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                    }`}>
                                      {act.status}
                                    </span>
                                  </div>
                                  <p className="text-gray-500 mt-1 line-clamp-1">{act.statement}</p>
                                  <div className="flex items-center gap-3 text-[11px] text-gray-400 mt-1">
                                    <span>Quantity: <strong>{act.quantity} {act.unit}</strong></span>
                                    <span>&bull;</span>
                                    <span>Date: {act.activity_date}</span>
                                    {act.points_awarded > 0 && (
                                      <>
                                        <span>&bull;</span>
                                        <span className="text-emerald-600 font-bold">+{act.points_awarded} pts</span>
                                      </>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setSelectedActivityDetail(act); }}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg shrink-0 cursor-pointer"
                                >
                                  View Details
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 3. CAMPAIGNS TAB */}
                    {profileTab === 'campaigns' && (
                      <div className="flex flex-col gap-3">
                        {tabLoading ? (
                          <div className="py-8 text-center text-xs text-gray-400">Loading campaign participation...</div>
                        ) : studentCampaigns.length === 0 ? (
                          <div className="py-8 text-center text-xs text-gray-400">No campaign registrations found.</div>
                        ) : (
                          <div className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                            {studentCampaigns.map(c => (
                              <div key={c.participant_id} className="py-3 flex items-start justify-between gap-3 text-xs">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-gray-800 dark:text-gray-200">{c.title}</span>
                                    <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                                      {c.campaign_status}
                                    </span>
                                    <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                      {c.participation_status || 'Registered'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3 text-[11px] text-gray-400 mt-1">
                                    <span>Category: <strong>{c.category}</strong></span>
                                    <span>&bull;</span>
                                    <span>Registered: {new Date(c.registered_at).toLocaleDateString()}</span>
                                    <span>&bull;</span>
                                    <span>Approved Contributions: <strong>{c.approved_campaign_activities}</strong></span>
                                    {c.campaign_bonus_points > 0 && (
                                      <>
                                        <span>&bull;</span>
                                        <span className="text-indigo-600 dark:text-indigo-400 font-bold">+{c.campaign_bonus_points} pts bonus</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 4. POINTS LEDGER TAB */}
                    {profileTab === 'points' && (
                      <div className="flex flex-col gap-4">
                        {/* Points Summary Cards (Section 5.F) */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                          <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'}`}>
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">Current Balance</span>
                            <span className="text-base font-black text-emerald-600 dark:text-emerald-400 block mt-0.5">
                              {studentPointsSummary?.currentBalance ?? profileData.stats.total_points} pts
                            </span>
                          </div>

                          <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'}`}>
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">Lifetime Earned</span>
                            <span className="text-base font-black text-teal-600 dark:text-teal-400 block mt-0.5">
                              {studentPointsSummary?.lifetimeEarned ?? profileData.stats.total_points} pts
                            </span>
                          </div>

                          <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'}`}>
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">Campaign Bonus</span>
                            <span className="text-base font-black text-indigo-500 block mt-0.5">
                              {studentPointsSummary?.campaignBonuses || 0} pts
                            </span>
                          </div>

                          <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'}`}>
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">Manual Adjustments</span>
                            <span className="text-base font-black text-purple-500 block mt-0.5">
                              {studentPointsSummary?.manualAdjustments || 0} pts
                            </span>
                          </div>

                          <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'}`}>
                            <span className="text-[10px] text-gray-400 font-bold uppercase block">Reversed Points</span>
                            <span className="text-base font-black text-rose-500 block mt-0.5">
                              {studentPointsSummary?.reversedPoints || 0} pts
                            </span>
                          </div>
                        </div>

                        {tabLoading ? (
                          <div className="py-8 text-center text-xs text-gray-400">Loading points transactions...</div>
                        ) : studentLedger.length === 0 ? (
                          <div className="py-8 text-center text-xs text-gray-400">No points ledger transactions recorded.</div>
                        ) : (
                          <div className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                            {studentLedger.map(tx => (
                              <div key={tx.transaction_id} className="py-2.5 flex items-center justify-between text-xs">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-gray-400">TX#{tx.transaction_id}</span>
                                    <span className="font-semibold text-gray-800 dark:text-gray-200">{tx.transaction_type}</span>
                                    {tx.reference_id && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-gray-100 dark:bg-gray-800 text-gray-600 font-mono">
                                        {tx.reference_id}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-gray-500 text-[11px] mt-0.5">{tx.reason || tx.calculation_details}</p>
                                  <span className="text-[10px] text-gray-400">{new Date(tx.created_at).toLocaleString()}</span>
                                </div>

                                <div className={`font-black text-sm ${
                                  tx.points_delta > 0 ? 'text-emerald-600' : 'text-rose-600'
                                }`}>
                                  {tx.points_delta > 0 ? `+${tx.points_delta}` : tx.points_delta} pts
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 5. REPORTS TAB */}
                    {profileTab === 'reports' && (
                      <div className="flex flex-col gap-3">
                        {tabLoading ? (
                          <div className="py-8 text-center text-xs text-gray-400">Loading reports...</div>
                        ) : studentReports.length === 0 ? (
                          <div className="py-8 text-center text-xs text-gray-400">No environmental reports submitted.</div>
                        ) : (
                          <div className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                            {studentReports.map(r => (
                              <div key={r.report_id} className="py-3 flex items-start justify-between text-xs">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-gray-400">RPT{String(r.report_id).padStart(3, '0')}</span>
                                    <span className="font-bold text-gray-800 dark:text-gray-200">{r.title}</span>
                                    <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                      {r.status}
                                    </span>
                                  </div>
                                  <p className="text-gray-500 mt-1">{r.description}</p>
                                  <span className="text-[10px] text-gray-400 block mt-1">Location: {r.location} &bull; {new Date(r.created_at).toLocaleDateString()}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* 6. ACCOUNT HISTORY TAB */}
                    {profileTab === 'history' && (
                      <div className="flex flex-col gap-3">
                        {tabLoading ? (
                          <div className="py-8 text-center text-xs text-gray-400">Loading audit history...</div>
                        ) : studentHistory.length === 0 ? (
                          <div className="py-8 text-center text-xs text-gray-400">No administrative status changes recorded.</div>
                        ) : (
                          <div className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                            {studentHistory.map(h => (
                              <div key={h.history_id} className="py-2.5 text-xs">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">{h.action_type}</span>
                                  <span className="text-[10px] text-gray-400">{new Date(h.created_at).toLocaleString()}</span>
                                </div>
                                <p className="text-gray-700 dark:text-gray-300 mt-1">{h.note}</p>
                                <span className="text-[10px] text-gray-400 block mt-0.5">Admin: {h.admin_name || 'System'}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

      {/* ========================================================================= */}
      {/* 6. SUSPEND ACCOUNT MODAL                                                  */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {suspendModalOpen && profileData && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md p-6 rounded-3xl border shadow-xl ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center mb-4">
                <Lock className="w-6 h-6" />
              </div>

              <h3 className="text-lg font-bold font-['Outfit']">Suspend Student Account</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                You are suspending <span className="font-semibold text-gray-900 dark:text-white">{profileData.full_name}</span> ({profileData.student_id}). All activities, reports, and points balances will remain preserved.
              </p>

              <div className="mt-4">
                <label className="block text-xs font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  Mandatory Suspension Reason *
                </label>
                <textarea
                  rows={3}
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="State the institutional reason for suspending this student account..."
                  className={`w-full p-3 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-rose-500 ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                  }`}
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setSuspendModalOpen(false); setSuspendReason(''); }}
                  className="px-4 py-2 rounded-xl border text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={suspendLoading || !suspendReason.trim()}
                  onClick={() => handleToggleStatus('Suspended')}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  {suspendLoading ? 'Suspending...' : 'Confirm Suspension'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 7. EDIT DEPARTMENT & NOTES MODAL                                          */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {editDeptModalOpen && profileData && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md p-6 rounded-3xl border shadow-xl ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-[#1E4336] mb-4">
                <h3 className="text-base font-bold font-['Outfit']">Edit Department & Notes</h3>
                <button
                  onClick={() => setEditDeptModalOpen(false)}
                  className="text-gray-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Department</label>
                  <select
                    value={newDepartment}
                    onChange={(e) => setNewDepartment(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                    }`}
                  >
                    {campusDepartments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Internal Administrative Notes</label>
                  <textarea
                    rows={3}
                    value={adminNoteInput}
                    onChange={(e) => setAdminNoteInput(e.target.value)}
                    placeholder="Enter confidential notes regarding this student..."
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                    }`}
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditDeptModalOpen(false)}
                  className="px-4 py-2 rounded-xl border text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleSaveDetails}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  {actionLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 8. ACTIVITY DETAILS MODAL                                                 */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {selectedActivityDetail && (
          <div className="fixed inset-0 z-70 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 rounded-3xl border shadow-2xl ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-[#1E4336] mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                      {selectedActivityDetail.activity_id || 'ACT-DETAILS'}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                      selectedActivityDetail.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500' :
                      selectedActivityDetail.status === 'Rejected' ? 'bg-rose-500/10 text-rose-500' :
                      'bg-amber-500/10 text-amber-500'
                    }`}>
                      {selectedActivityDetail.status || 'Pending'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold font-['Outfit'] mt-1">
                    {selectedActivityDetail.activity_name || 'Activity Submission'}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedActivityDetail(null)}
                  className="p-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-[#1E4336] text-gray-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                {/* Photo Evidence if present */}
                {selectedActivityDetail.photo_url && (
                  <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-[#1E4336] max-h-56 bg-black/5">
                    <img
                      src={resolveMediaUrl(selectedActivityDetail.photo_url)}
                      alt="Activity proof"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Grid Info */}
                <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336]">
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Category</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {selectedActivityDetail.category_name || selectedActivityDetail.category_id || 'General'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Eco Points</span>
                    <span className="font-bold text-amber-500">
                      +{selectedActivityDetail.points_awarded ?? 0} pts
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Quantity</span>
                    <span className="font-semibold">
                      {selectedActivityDetail.quantity || 0} {selectedActivityDetail.unit || 'units'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Submission Date</span>
                    <span className="font-semibold">
                      {selectedActivityDetail.created_at || selectedActivityDetail.activity_date
                        ? new Date(selectedActivityDetail.created_at || selectedActivityDetail.activity_date).toLocaleDateString()
                        : 'N/A'}
                    </span>
                  </div>
                  {selectedActivityDetail.location && (
                    <div className="col-span-2">
                      <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Location</span>
                      <span className="font-semibold">{selectedActivityDetail.location}</span>
                    </div>
                  )}
                </div>

                {/* Statement / Description */}
                <div>
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Description / Statement</span>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336] leading-relaxed">
                    {selectedActivityDetail.statement || selectedActivityDetail.description || 'No description provided.'}
                  </div>
                </div>

                {/* Admin Note if present */}
                {selectedActivityDetail.admin_note && (
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">Administrator Note</span>
                    <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      {selectedActivityDetail.admin_note}
                    </div>
                  </div>
                )}

                {/* Rejection Reason if present */}
                {selectedActivityDetail.rejection_reason && (
                  <div>
                    <span className="text-[10px] text-rose-400 uppercase tracking-wider block mb-1">Rejection Reason</span>
                    <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                      {selectedActivityDetail.rejection_reason}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedActivityDetail(null)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
