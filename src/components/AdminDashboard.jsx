import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield,
  Users,
  Globe,
  LogOut,
  Search,
  Moon,
  Sun,
  FileText,
  AlertTriangle,
  Image as ImageIcon,
  X
} from 'lucide-react';
import { fetchLeaderboardUsers } from '../services/auth';
import { fetchAdminActivitiesApi, updateActivityStatusApi } from '../services/activities';
import { fetchAdminReportsApi, updateReportStatusApi } from '../services/reports';

export default function AdminDashboard({
  user,
  onLogout,
  onNavigateToPublic,
  onNavigateToStudentDashboard,
  isDarkMode = false,
  onToggleTheme,
}) {
  const [adminTab, setAdminTab] = useState('activities'); // 'activities' | 'reports' | 'users'
  const [usersList, setUsersList] = useState([]);
  const [activitiesList, setActivitiesList] = useState([]);
  const [reportsList, setReportsList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Filters
  const [activityStatusFilter, setActivityStatusFilter] = useState('All');
  const [reportStatusFilter, setReportStatusFilter] = useState('All');

  // Selected for review modal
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

  // If user is not admin, show Access Denied
  const isAuthorized = user?.role === 'admin';

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [usersData, actsData, repsData] = await Promise.all([
        fetchLeaderboardUsers(),
        fetchAdminActivitiesApi('All'),
        fetchAdminReportsApi('All')
      ]);

      if (usersData?.users) setUsersList(usersData.users);
      if (actsData?.success && actsData.activities) setActivitiesList(actsData.activities);
      if (repsData?.success && repsData.reports) setReportsList(repsData.reports);
    } catch (err) {
      console.error('Failed to load admin dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthorized) {
      loadAdminData();
    }
  }, [isAuthorized]);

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
            You are signed in as <span className="font-semibold text-emerald-600">{user?.name || user?.email}</span> (Student Account). Institutional administrator privileges are required to view this area.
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

  // Activity Review Action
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
      } else {
        setActReviewError(res.error || 'Failed to update activity review.');
      }
    } catch {
      setActReviewError('Network error updating activity.');
    } finally {
      setActReviewLoading(false);
    }
  };

  // Report Review Action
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

  const pendingActivitiesCount = activitiesList.filter(a => a.status === 'Pending').length;
  const approvedActivitiesCount = activitiesList.filter(a => a.status === 'Approved').length;
  const pendingReportsCount = reportsList.filter(r => r.status === 'Pending').length;
  const resolvedReportsCount = reportsList.filter(r => r.status === 'Resolved').length;

  return (
    <div className={`min-h-screen w-full font-['Plus_Jakarta_Sans',sans-serif] ${
      isDarkMode ? 'bg-[#061611] text-[#E2E8F0]' : 'bg-[#F8FAF7] text-[#1E293B]'
    }`}>
      {/* Top Admin Navbar */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md px-6 py-4 flex items-center justify-between ${
        isDarkMode ? 'bg-[#061611]/90 border-[#1E4336]' : 'bg-white/90 border-gray-200'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#1E3A8A] flex items-center justify-center text-white shadow-md">
            <Shield className="w-5 h-5 fill-white/20" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold font-['Outfit'] tracking-tight">EcoTrack Administration</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
                Institutional Portal
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {user?.college || 'Campus'} &bull; {user?.name || user?.fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isDarkMode ? 'border-[#1E4336] text-amber-400 hover:bg-[#122E23]' : 'border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
              title="Toggle theme"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={onNavigateToPublic}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              isDarkMode
                ? 'border-[#1E4336] text-[#5EEAD4] hover:bg-[#122E23]'
                : 'border-emerald-600/30 text-emerald-800 hover:bg-emerald-50'
            }`}
            title="Go to Homepage"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Public Site</span>
          </button>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <div className={`p-6 sm:p-8 rounded-3xl border mb-8 ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#0B231B] to-[#071813] border-[#1E4336]'
            : 'bg-gradient-to-br from-white to-[#F0FDF4] border-[#E2E8F0] shadow-sm'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                Institutional Oversight
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] mt-1">
                Campus Sustainability Governance
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-xl">
                Review environmental activity submissions, investigate student issue reports, and audit MySQL database records in real time.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onNavigateToStudentDashboard}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                View Student Dashboard Mode
              </button>
            </div>
          </div>
        </div>

        {/* Overview Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Activity Submissions</span>
              <FileText className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">{activitiesList.length}</div>
            <span className="text-[11px] text-amber-500 font-medium">
              {pendingActivitiesCount} Pending Verification &bull; {approvedActivitiesCount} Approved
            </span>
          </div>

          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Environmental Reports</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">{reportsList.length}</div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              {pendingReportsCount} Pending &bull; {resolvedReportsCount} Resolved
            </span>
          </div>

          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Registered Campus Users</span>
              <Users className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">{usersList.length}</div>
            <span className="text-[11px] text-gray-400">Enrolled across departments</span>
          </div>

          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Database Authority</span>
              <Shield className="w-4 h-4 text-teal-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">MySQL Active</div>
            <span className="text-[11px] text-teal-600 dark:text-teal-400">100% Parameterized & Secured</span>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-3 border-b border-gray-200 dark:border-[#1E4336] mb-6">
          <button
            onClick={() => { setAdminTab('activities'); setSearchTerm(''); }}
            className={`pb-3 text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors relative ${
              adminTab === 'activities'
                ? 'text-teal-600 dark:text-teal-400 border-b-2 border-teal-500'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Activity Submissions ({activitiesList.length})</span>
            {pendingActivitiesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-bold">
                {pendingActivitiesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => { setAdminTab('reports'); setSearchTerm(''); }}
            className={`pb-3 text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors relative ${
              adminTab === 'reports'
                ? 'text-teal-600 dark:text-teal-400 border-b-2 border-teal-500'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Environmental Reports ({reportsList.length})</span>
            {pendingReportsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-bold">
                {pendingReportsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => { setAdminTab('users'); setSearchTerm(''); }}
            className={`pb-3 text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors relative ${
              adminTab === 'users'
                ? 'text-teal-600 dark:text-teal-400 border-b-2 border-teal-500'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Campus Roster ({usersList.length})</span>
          </button>
        </div>

        {/* Tab 1: Activities Management */}
        {adminTab === 'activities' && (
          <div className={`rounded-3xl border overflow-hidden ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="p-6 border-b border-gray-200 dark:border-[#1E4336] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold font-['Outfit']">Student Activity Submissions</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Review student evidence, approve verifications, and award eco points
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Status Filter */}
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

        {/* Tab 2: Reports Management */}
        {adminTab === 'reports' && (
          <div className={`rounded-3xl border overflow-hidden ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="p-6 border-b border-gray-200 dark:border-[#1E4336] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold font-['Outfit']">Campus Environmental Issue Reports</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Track campus hazard reports, review evidence, and record institutional resolutions
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Status Filter */}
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
                    placeholder="Search report, ID, or student..."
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
                    <th className="py-3 px-5 font-semibold">Student</th>
                    <th className="py-3 px-5 font-semibold">Category & Title</th>
                    <th className="py-3 px-5 font-semibold">Location</th>
                    <th className="py-3 px-5 font-semibold">Date Observed</th>
                    <th className="py-3 px-5 font-semibold">Evidence</th>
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
                      <td colSpan={8} className="py-8 text-center text-gray-400">No environmental reports matching this filter.</td>
                    </tr>
                  ) : (
                    filteredReports.map((rep) => (
                      <tr key={rep.report_id || rep.id} className="hover:bg-teal-500/5 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-teal-600 dark:text-teal-400 font-bold">
                          {rep.reference_id || `#${rep.report_id}`}
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="font-semibold block">{rep.student_name || rep.full_name || `User #${rep.user_id}`}</span>
                          <span className="text-[11px] text-gray-400 block">{rep.college || ''}</span>
                        </td>
                        <td className="py-3.5 px-5 max-w-xs">
                          <span className="font-semibold block truncate">{rep.title}</span>
                          <span className="text-[10px] text-gray-400 block truncate">{rep.category}</span>
                        </td>
                        <td className="py-3.5 px-5 text-gray-500 dark:text-gray-400">{rep.location || 'Campus'}</td>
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
                              <span>Photo</span>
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
                                  ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30'
                                  : rep.status === 'Under Review'
                                    ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30'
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
                            Update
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

        {/* Tab 3: Registered Users Table */}
        {adminTab === 'users' && (
          <div className={`rounded-3xl border overflow-hidden ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="p-6 border-b border-gray-200 dark:border-[#1E4336] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold font-['Outfit']">Registered Campus Participants</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">Live roster from MySQL database</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search user or department..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:outline-none ${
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
                    <th className="py-3.5 px-6 font-semibold">User ID</th>
                    <th className="py-3.5 px-6 font-semibold">Full Name</th>
                    <th className="py-3.5 px-6 font-semibold">Institution / College</th>
                    <th className="py-3.5 px-6 font-semibold">Department</th>
                    <th className="py-3.5 px-6 font-semibold">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-[#1E4336]">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">Loading campus roster...</td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">No matching participants found.</td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.user_id} className="hover:bg-emerald-500/5 transition-colors">
                        <td className="py-3.5 px-6 font-mono text-gray-400">#{u.user_id}</td>
                        <td className="py-3.5 px-6 font-semibold">{u.full_name}</td>
                        <td className="py-3.5 px-6 text-gray-500 dark:text-gray-400">{u.college || '—'}</td>
                        <td className="py-3.5 px-6 text-gray-500 dark:text-gray-400">{u.department || 'General'}</td>
                        <td className="py-3.5 px-6">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            u.role === 'admin'
                              ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30'
                              : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {u.role || 'student'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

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
                    <option value="Approved">Approved (Awards 100 Eco Points)</option>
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

      {/* Report Review Modal */}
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

              {/* Report Review Controls */}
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
