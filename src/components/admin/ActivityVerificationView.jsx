import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Clock3,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Eye,
  Layers,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Download,
  Image as ImageIcon,
  Check,
  X,
  FileText,
  User,
  Recycle,
  TreePine,
  Bike,
  Droplet,
  Users,
  ShieldAlert,
  Calendar,
  MapPin,
  Sparkles,
} from 'lucide-react';
import CampusBannerIllustration from './CampusBannerIllustration';
import {
  fetchAdminActivitiesApi,
  fetchActivityStatsApi,
  fetchActivityDepartmentsApi,
  updateActivityStatusApi,
  bulkActivityActionApi,
  fetchActivityHistoryApi,
} from '../../services/activities';
import { previewActivityPointsApi } from '../../services/adminPoints';
import { resolveMediaUrl } from '../../config/api';

// 5 EcoTrack Categories
const CATEGORY_CONFIG = {
  'waste-recycling': {
    name: 'Waste & Recycling',
    color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
    icon: Recycle,
  },
  'tree-planting': {
    name: 'Tree Planting',
    color: 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300 border-teal-200 dark:border-teal-800/60',
    icon: TreePine,
  },
  'sustainable-transport': {
    name: 'Sustainable Transport',
    color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-800/60',
    icon: Bike,
  },
  'energy-water': {
    name: 'Energy & Water',
    color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    icon: Droplet,
  },
  'community-awareness': {
    name: 'Community & Awareness',
    color: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-800/60',
    icon: Users,
  },
};

export default function ActivityVerificationView({ isDarkMode = false }) {
  // Active view: 'submissions' | 'history'
  const [activeTab, setActiveTab] = useState('submissions');

  // Stats
  const [stats, setStats] = useState({
    totalSubmissions: 0,
    pending: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
    flagged: 0,
    avgVerificationTime: '—',
  });

  // Data lists
  const [activities, setActivities] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedDateRange, setSelectedDateRange] = useState('All Time');
  const [selectedWasteCategory, setSelectedWasteCategory] = useState('All');
  const [selectedWasteActivityType, setSelectedWasteActivityType] = useState('All');

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkActionDropdown, setBulkActionDropdown] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);

  // Review Drawer state
  const [activeDrawerActivity, setActiveDrawerActivity] = useState(null);
  const [activityHistoryLogs, setActivityHistoryLogs] = useState([]);
  const [drawerHistoryLoading, setDrawerHistoryLoading] = useState(false);
  const [pointsPreview, setPointsPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Modal actions in drawer
  const [confirmApproveModal, setConfirmApproveModal] = useState(false);
  const [confirmRejectModal, setConfirmRejectModal] = useState(false);
  const [confirmCorrectionModal, setConfirmCorrectionModal] = useState(false);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [correctionInstructionsInput, setCorrectionInstructionsInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  // Image preview modal
  const [expandedImage, setExpandedImage] = useState(null);

  // Load all initial data
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, deptsData, actsData] = await Promise.all([
        fetchActivityStatsApi(),
        fetchActivityDepartmentsApi(),
        fetchAdminActivitiesApi('All', {
          category: selectedCategory,
          department: selectedDepartment,
          status: selectedStatus,
          search: searchTerm,
          dateRange: selectedDateRange,
          wasteCategory: selectedWasteCategory,
          activityType: selectedWasteActivityType,
        }),
      ]);

      if (statsData) {
        setStats(statsData);
      }
      if (deptsData) {
        setDepartments(deptsData);
      }
      if (actsData?.success) {
        setActivities(actsData.activities || []);
      }
    } catch (err) {
      console.error('[Activity Verification] loadData error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategory, selectedDepartment, selectedStatus, selectedDateRange, selectedWasteCategory, selectedWasteActivityType]);

  // Load history logs and points preview when an activity is opened in drawer
  const handleOpenDrawer = async (act) => {
    setActiveDrawerActivity(act);
    setDrawerHistoryLoading(true);
    setActionError('');
    setPreviewLoading(true);
    setPointsPreview(null);
    try {
      const [history, previewRes] = await Promise.all([
        fetchActivityHistoryApi(act.activity_id).catch(() => []),
        previewActivityPointsApi(act.category_id, act.activity_name, act.quantity).catch(() => null),
      ]);
      setActivityHistoryLogs(history || []);
      if (previewRes && previewRes.success) {
        setPointsPreview(previewRes.data);
      }
    } catch (err) {
      console.error('Failed to load activity drawer details:', err);
    } finally {
      setDrawerHistoryLoading(false);
      setPreviewLoading(false);
    }
  };

  // Close drawer
  const handleCloseDrawer = () => {
    setActiveDrawerActivity(null);
    setPointsPreview(null);
    setConfirmApproveModal(false);
    setConfirmRejectModal(false);
    setConfirmCorrectionModal(false);
    setAdminNoteInput('');
    setRejectionReasonInput('');
    setCorrectionInstructionsInput('');
    setActionError('');
  };

  // Status transitions
  const handleApprove = async () => {
    if (!activeDrawerActivity) return;
    setActionLoading(true);
    setActionError('');
    try {
      const res = await updateActivityStatusApi(activeDrawerActivity.activity_id, {
        status: 'Approved',
        adminNote: adminNoteInput.trim() || 'Submission verified and approved by campus administrator.',
      });

      if (res.success) {
        handleCloseDrawer();
        await loadData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setActionError(res.error || 'Failed to approve activity.');
      }
    } catch (err) {
      setActionError('Network error while approving submission.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!activeDrawerActivity) return;
    if (!rejectionReasonInput.trim()) {
      setActionError('A valid rejection reason is required.');
      return;
    }
    setActionLoading(true);
    setActionError('');
    try {
      const res = await updateActivityStatusApi(activeDrawerActivity.activity_id, {
        status: 'Rejected',
        rejectionReason: rejectionReasonInput.trim(),
        adminNote: adminNoteInput.trim() || null,
      });

      if (res.success) {
        handleCloseDrawer();
        await loadData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setActionError(res.error || 'Failed to reject activity.');
      }
    } catch (err) {
      setActionError('Network error while rejecting submission.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestCorrection = async () => {
    if (!activeDrawerActivity) return;
    if (!correctionInstructionsInput.trim()) {
      setActionError('Please specify correction instructions for the student.');
      return;
    }
    setActionLoading(true);
    setActionError('');
    try {
      const res = await updateActivityStatusApi(activeDrawerActivity.activity_id, {
        status: 'Correction Requested',
        correctionInstructions: correctionInstructionsInput.trim(),
        adminNote: correctionInstructionsInput.trim(),
      });

      if (res.success) {
        handleCloseDrawer();
        await loadData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setActionError(res.error || 'Failed to request correction.');
      }
    } catch (err) {
      setActionError('Network error while requesting correction.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkFlagged = async () => {
    if (!activeDrawerActivity) return;
    setActionLoading(true);
    setActionError('');
    try {
      const res = await updateActivityStatusApi(activeDrawerActivity.activity_id, {
        status: 'Flagged',
        riskLevel: 'High Risk',
        adminNote: 'Marked for detailed verification audit by administrator.',
      });

      if (res.success) {
        handleCloseDrawer();
        await loadData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setActionError(res.error || 'Failed to flag submission.');
      }
    } catch (err) {
      setActionError('Network error while flagging submission.');
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk actions
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(activities.map((a) => a.activity_id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleExecuteBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    setBulkActionDropdown(false);
    setBulkLoading(true);
    try {
      let note = '';
      if (action === 'approve') note = 'Bulk approved by campus administrator.';
      else if (action === 'flag') note = 'Bulk flagged for review by campus administrator.';
      else if (action === 'review') note = 'Bulk moved to Under Review queue.';

      const res = await bulkActivityActionApi(action, selectedIds, note);
      if (res.success) {
        setSelectedIds([]);
        await loadData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      }
    } catch (err) {
      console.error('Bulk action error:', err);
    } finally {
      setBulkLoading(false);
    }
  };

  // Export selected / filtered to CSV
  const handleExportCSV = () => {
    const listToExport = selectedIds.length > 0
      ? activities.filter((a) => selectedIds.includes(a.activity_id))
      : activities;

    if (listToExport.length === 0) return;

    const headers = ['Activity ID', 'Student', 'Student ID', 'Department', 'Category', 'Activity Title', 'Quantity', 'Unit', 'Submitted Date', 'Status', 'Points'];
    const rows = listToExport.map((a) => [
      `ACT${String(a.activity_id).padStart(3, '0')}`,
      `"${a.student_name || ''}"`,
      `"${a.user_id || ''}"`,
      `"${a.department || ''}"`,
      `"${a.category_name || ''}"`,
      `"${(a.activity_name || '').replace(/"/g, '""')}"`,
      `"${a.quantity || ''}"`,
      `"${a.unit || ''}"`,
      `"${a.created_at || a.activity_date || ''}"`,
      `"${a.status || ''}"`,
      a.points_awarded || 0,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ecotrack_activity_verifications_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered activities on client side for fast instant search
  const filteredActivities = useMemo(() => {
    return activities.filter((act) => {
      const q = searchTerm.toLowerCase().trim();
      if (!q) return true;
      const actIdStr = `act${String(act.activity_id).padStart(3, '0')}`;
      return (
        actIdStr.includes(q) ||
        (act.activity_name || '').toLowerCase().includes(q) ||
        (act.statement || '').toLowerCase().includes(q) ||
        (act.student_name || '').toLowerCase().includes(q) ||
        (act.department || '').toLowerCase().includes(q) ||
        (act.student_email || '').toLowerCase().includes(q)
      );
    });
  }, [activities, searchTerm]);

  // Format activity ID (e.g. ACT001)
  const formatActId = (id) => `ACT${String(id).padStart(3, '0')}`;

  // Helper for category badge styling
  const getCategoryBadge = (catId, catName) => {
    const config = CATEGORY_CONFIG[catId] || {
      name: catName || 'Sustainability',
      color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
      icon: Recycle,
    };
    const IconComp = config.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${config.color}`}>
        <IconComp className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate max-w-[130px]">{config.name}</span>
      </span>
    );
  };

  // Helper for status pill
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Approved
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            Pending
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-300 dark:border-blue-800">
            <Search className="w-3.5 h-3.5" />
            Under Review
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-300 dark:border-rose-800">
            <XCircle className="w-3.5 h-3.5" />
            Rejected
          </span>
        );
      case 'Flagged':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-400 border border-purple-300 dark:border-purple-800">
            <AlertTriangle className="w-3.5 h-3.5" />
            Flagged
          </span>
        );
      case 'Correction Requested':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-400 border border-orange-300 dark:border-orange-800">
            <RotateCcw className="w-3.5 h-3.5" />
            Needs Correction
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {status}
          </span>
        );
    }
  };

  // Determine if photo is required
  const isPhotoRequired = (categoryId) => {
    return categoryId === 'waste-recycling' || categoryId === 'tree-planting';
  };

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER BANNER (Matching Reference Image Exact Design)             */}
      {/* ========================================================================= */}
      <div className={`relative rounded-3xl border overflow-hidden p-6 sm:p-7 shadow-xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 max-w-xl">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
              <ClipboardCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold font-['Outfit'] text-[#172B22] dark:text-white tracking-tight">
                  Activity Verification
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  Campus Oversight
                </span>
              </div>
              <p className="text-xs text-[#728078] dark:text-gray-400 mt-1">
                Review, verify and manage student sustainability submissions
              </p>
            </div>
          </div>
        </div>

        {/* Rolling Hills & Campus Vector Artwork */}
        <div className="absolute right-0 top-0 bottom-0 w-1/2 max-w-xl pointer-events-none opacity-90 dark:opacity-40 hidden md:block">
          <CampusBannerIllustration className="w-full h-full" />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SEVEN STATISTICS CARDS (Matching Reference Layout & Interaction)      */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-3.5">
        {/* 1. Total Submissions */}
        <button
          onClick={() => setSelectedStatus('All')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'All'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-emerald-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">All</span>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Total Submissions</div>
          <div className="text-2xl font-black font-['Outfit'] text-[#172B22] dark:text-white mt-1">
            {stats.totalSubmissions}
          </div>
        </button>

        {/* 2. Pending */}
        <button
          onClick={() => setSelectedStatus('Pending')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'Pending'
              ? 'ring-2 ring-amber-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-amber-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            {stats.pending > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            )}
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Pending</div>
          <div className="text-2xl font-black font-['Outfit'] text-amber-600 dark:text-amber-400 mt-1">
            {stats.pending}
          </div>
        </button>

        {/* 3. Under Review */}
        <button
          onClick={() => setSelectedStatus('Under Review')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'Under Review'
              ? 'ring-2 ring-blue-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-blue-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Search className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Under Review</div>
          <div className="text-2xl font-black font-['Outfit'] text-blue-600 dark:text-blue-400 mt-1">
            {stats.underReview}
          </div>
        </button>

        {/* 4. Approved */}
        <button
          onClick={() => setSelectedStatus('Approved')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'Approved'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-emerald-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Approved</div>
          <div className="text-2xl font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400 mt-1">
            {stats.approved}
          </div>
        </button>

        {/* 5. Rejected */}
        <button
          onClick={() => setSelectedStatus('Rejected')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'Rejected'
              ? 'ring-2 ring-rose-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-rose-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Rejected</div>
          <div className="text-2xl font-black font-['Outfit'] text-rose-600 dark:text-rose-400 mt-1">
            {stats.rejected}
          </div>
        </button>

        {/* 6. Flagged */}
        <button
          onClick={() => setSelectedStatus('Flagged')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'Flagged'
              ? 'ring-2 ring-purple-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-purple-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Flagged</div>
          <div className="text-2xl font-black font-['Outfit'] text-purple-600 dark:text-purple-400 mt-1">
            {stats.flagged}
          </div>
        </button>

        {/* 7. Avg. Verification Time */}
        <div className={`p-4 rounded-2xl border text-left shadow-2xs ${
          isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Clock3 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Avg. Verification</div>
          <div className="text-xl font-black font-['Outfit'] text-teal-600 dark:text-teal-400 mt-1 truncate">
            {stats.avgVerificationTime}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. TOOLBAR: FILTERS, SEARCH, BULK ACTIONS                                */}
      {/* ========================================================================= */}
      <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shadow-2xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Box */}
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by student, ID, or activity..."
              className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 transition-colors ${
                isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-[#172B22]'
              }`}
            />
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-emerald-500 cursor-pointer ${
              isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
            }`}
          >
            <option value="All">All Categories</option>
            <option value="waste-recycling">Waste & Recycling</option>
            <option value="tree-planting">Tree Planting & Biodiversity</option>
            <option value="sustainable-transport">Sustainable Transport</option>
            <option value="energy-water">Energy & Water Conservation</option>
            <option value="community-awareness">Community & Awareness</option>
          </select>

          {/* Waste Category Filter */}
          {(selectedCategory === 'All' || selectedCategory === 'waste-recycling') && (
            <select
              value={selectedWasteCategory}
              onChange={(e) => setSelectedWasteCategory(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-emerald-500 cursor-pointer ${
                isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
              }`}
            >
              <option value="All">All Waste Types</option>
              <option value="Plastic">Plastic</option>
              <option value="Glass">Glass</option>
              <option value="Paper">Paper</option>
              <option value="Metal">Metal</option>
              <option value="E-waste">E-waste</option>
            </select>
          )}

          {/* Waste Activity Type Filter */}
          {(selectedCategory === 'All' || selectedCategory === 'waste-recycling') && (
            <select
              value={selectedWasteActivityType}
              onChange={(e) => setSelectedWasteActivityType(e.target.value)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-emerald-500 cursor-pointer ${
                isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
              }`}
            >
              <option value="All">All Activity Types</option>
              <option value="Waste collected">Waste collected</option>
              <option value="Waste segregated">Waste segregated</option>
              <option value="Waste sent for recycling">Waste sent for recycling</option>
            </select>
          )}

          {/* Department Dropdown */}
          <select
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-emerald-500 cursor-pointer ${
              isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
            }`}
          >
            <option value="All">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-emerald-500 cursor-pointer ${
              isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
            }`}
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Flagged">Flagged</option>
            <option value="Correction Requested">Correction Requested</option>
          </select>

          {/* Date Range Dropdown */}
          <select
            value={selectedDateRange}
            onChange={(e) => setSelectedDateRange(e.target.value)}
            className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:border-emerald-500 cursor-pointer ${
              isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
            }`}
          >
            <option value="All Time">Select Date Range</option>
            <option value="Today">Today</option>
            <option value="Last 7 days">Last 7 Days</option>
            <option value="Last 30 days">Last 30 Days</option>
          </select>

          {/* Clear Filters button */}
          {(selectedCategory !== 'All' || selectedDepartment !== 'All' || selectedStatus !== 'All' || selectedDateRange !== 'All Time' || selectedWasteCategory !== 'All' || selectedWasteActivityType !== 'All' || searchTerm) && (
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSelectedDepartment('All');
                setSelectedStatus('All');
                setSelectedDateRange('All Time');
                setSelectedWasteCategory('All');
                setSelectedWasteActivityType('All');
                setSearchTerm('');
              }}
              className="px-2.5 py-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Right side: Bulk Actions Dropdown & Export */}
        <div className="flex items-center gap-2">
          {/* Bulk Actions Button */}
          <div className="relative">
            <button
              onClick={() => setBulkActionDropdown(!bulkActionDropdown)}
              disabled={selectedIds.length === 0 || bulkLoading}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                selectedIds.length > 0
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700 shadow-xs'
                  : 'bg-gray-100 dark:bg-[#122E23] text-gray-400 border-gray-200 dark:border-[#1E4336] cursor-not-allowed'
              }`}
            >
              <span>Bulk Actions {selectedIds.length > 0 && `(${selectedIds.length})`}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {bulkActionDropdown && selectedIds.length > 0 && (
              <div className={`absolute right-0 mt-2 w-48 p-2 rounded-2xl border shadow-xl z-30 text-xs ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-800'
              }`}>
                <button
                  onClick={() => handleExecuteBulkAction('approve')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-emerald-600 flex items-center gap-2 cursor-pointer font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve Selected
                </button>
                <button
                  onClick={() => handleExecuteBulkAction('flag')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-600 flex items-center gap-2 cursor-pointer font-medium"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Mark for Further Review
                </button>
                <button
                  onClick={() => handleExecuteBulkAction('review')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/40 text-blue-600 flex items-center gap-2 cursor-pointer font-medium"
                >
                  <Search className="w-3.5 h-3.5" />
                  Set to Under Review
                </button>
                <div className="border-t border-gray-100 dark:border-[#1E4336] my-1" />
                <button
                  onClick={handleExportCSV}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-gray-100 dark:hover:bg-[#122E23] text-gray-700 dark:text-gray-300 flex items-center gap-2 cursor-pointer font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Selected (CSV)
                </button>
              </div>
            )}
          </div>

          {/* Export All Filtered button */}
          <button
            onClick={handleExportCSV}
            title="Export filtered submissions to CSV"
            className={`p-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
              isDarkMode
                ? 'bg-[#071F17] border-[#1E4336] text-gray-300 hover:text-white hover:bg-[#122E23]'
                : 'bg-[#F9FAF8] border-gray-200 text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. SUBMISSIONS TABLE (Matches Reference Table Columns & Design)          */}
      {/* ========================================================================= */}
      <div className={`rounded-3xl border overflow-hidden shadow-xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={`border-b ${
              isDarkMode ? 'bg-[#061D15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#728078]'
            }`}>
              <tr>
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={activities.length > 0 && selectedIds.length === activities.length}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Activity ID</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Student</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Category</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Activity Details</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Quantity</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Submitted</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Evidence</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px]">Status</th>
                <th className="py-3.5 px-4 font-bold tracking-wider uppercase text-[10px] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-gray-400">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading student submissions from MySQL...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredActivities.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center">
                    <div className="max-w-sm mx-auto flex flex-col items-center">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
                        <ClipboardCheck className="w-7 h-7" />
                      </div>
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                        {activities.length === 0 ? 'No activity submissions available.' : 'No submissions found'}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        {activities.length === 0 ? 'Logged student activities will appear here for verification.' : 'There are currently no student activities matching your selected filters.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredActivities.map((act) => {
                  const isSelected = selectedIds.includes(act.activity_id);
                  const studentInitials = (act.student_name || 'Student')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();

                  const photoReq = isPhotoRequired(act.category_id);

                  return (
                    <tr
                      key={act.activity_id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                          : 'hover:bg-[#F3F8F0]/60 dark:hover:bg-[#0E2D22]/50'
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelect(act.activity_id)}
                          className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </td>

                      {/* Activity ID */}
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">
                        {formatActId(act.activity_id)}
                      </td>

                      {/* Student Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
                            {studentInitials}
                          </div>
                          <div>
                            <span className="font-bold text-[#172B22] dark:text-white block leading-tight">
                              {act.student_name || `Student #${act.user_id}`}
                            </span>
                            <span className="text-[10px] text-[#728078] dark:text-gray-400 block mt-0.5">
                              {act.student_id ? `${act.student_id} • ` : ''}{act.department || 'General'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category Badge */}
                      <td className="py-3.5 px-4">
                        {getCategoryBadge(act.category_id, act.category_name)}
                      </td>

                      {/* Activity Details */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-bold text-[#172B22] dark:text-gray-100 truncate flex items-center gap-1.5 flex-wrap">
                          {act.waste_category && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              {act.waste_category}
                            </span>
                          )}
                          {act.waste_activity_type && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              {act.waste_activity_type}
                            </span>
                          )}
                          <span>{act.activity_name}</span>
                        </div>
                        <div className="text-[11px] text-[#728078] dark:text-gray-400 truncate mt-0.5">
                          {act.statement || 'No description provided.'}
                        </div>
                      </td>

                      {/* Quantity */}
                      <td className="py-3.5 px-4 font-bold text-[#172B22] dark:text-gray-200 whitespace-nowrap">
                        {act.quantity ? `${act.quantity} ${act.unit || ''}` : '—'}
                      </td>

                      {/* Submitted Date & Time */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-[11px] font-semibold text-[#172B22] dark:text-gray-200">
                          {act.created_at ? new Date(act.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Nov 1, 2026'}
                        </div>
                        <div className="text-[10px] text-[#728078] dark:text-gray-400 mt-0.5">
                          {act.created_at ? new Date(act.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '10:24 AM'}
                        </div>
                      </td>

                      {/* Evidence Photo Preview */}
                      <td className="py-3.5 px-4">
                        {act.photo_url ? (
                          <button
                            onClick={() => setExpandedImage(resolveMediaUrl(act.photo_url))}
                            className="relative group rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 w-11 h-9 flex items-center justify-center bg-gray-100 dark:bg-gray-800 cursor-pointer shadow-2xs"
                          >
                            <img
                              src={resolveMediaUrl(act.photo_url)}
                              alt="Evidence"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white">
                              <Eye className="w-3.5 h-3.5" />
                            </div>
                          </button>
                        ) : !photoReq ? (
                          <span className="text-[10px] text-gray-400 italic">No photo req.</span>
                        ) : (
                          <span className="text-[10px] text-amber-500 font-medium">Pending upload</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          {getStatusBadge(act.status)}
                          {act.risk_level && act.risk_level !== 'Low Risk' && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-sm bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                              {act.risk_level}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenDrawer(act)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs shadow-xs cursor-pointer transition-colors"
                        >
                          <span>{act.status === 'Approved' ? 'View' : 'Review'}</span>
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
      </div>

      {/* ========================================================================= */}
      {/* 5. SLIDE-OVER REVIEW DRAWER (Matching Reference Right-Side Panel)        */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activeDrawerActivity && (
          <div className="fixed inset-0 z-50 flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseDrawer}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />

            {/* Slide-in Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className={`relative z-10 w-full max-w-lg h-full overflow-y-auto flex flex-col justify-between shadow-2xl ${
                isDarkMode ? 'bg-[#0B231B] border-l border-[#1E4336] text-[#E2E8F0]' : 'bg-white border-l border-[#DCEBDD] text-[#172B22]'
              }`}
            >
              {/* Drawer Header */}
              <div className="p-6 border-b border-gray-100 dark:border-[#1E4336] flex items-center justify-between sticky top-0 bg-white dark:bg-[#0B231B] z-10">
                <div>
                  <h2 className="text-xl font-bold font-['Outfit']">Activity Review</h2>
                  <p className="text-xs text-[#728078] dark:text-gray-400">
                    Verify submission #{formatActId(activeDrawerActivity.activity_id)}
                  </p>
                </div>
                <button
                  onClick={handleCloseDrawer}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="p-6 space-y-6 flex-1">
                {/* Error Banner */}
                {actionError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}

                {/* Section A: Student Information */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400">
                      Student Information
                    </span>
                    <button
                      onClick={() => alert(`Student: ${activeDrawerActivity.student_name}\nEmail: ${activeDrawerActivity.student_email || 'student@ecotrack.demo'}\nDepartment: ${activeDrawerActivity.department || 'CSE'}`)}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Profile</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-base shrink-0">
                      {(activeDrawerActivity.student_name || 'Student')
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#172B22] dark:text-white">
                        {activeDrawerActivity.student_name || `User #${activeDrawerActivity.user_id}`}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {activeDrawerActivity.student_id ? `${activeDrawerActivity.student_id} • ` : ''}{activeDrawerActivity.department || 'General'}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {activeDrawerActivity.student_email || 'student@ecotrack.demo'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section B: Activity Information */}
                <div className={`p-4 rounded-2xl border space-y-3 ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400 block">
                    Activity Information
                  </span>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-sm text-[#172B22] dark:text-white block">
                          {activeDrawerActivity.activity_name}
                        </span>
                        <div className="mt-1">
                          {getCategoryBadge(activeDrawerActivity.category_id, activeDrawerActivity.category_name)}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200 dark:border-[#1E4336]">
                      <div>
                        <span className="text-[10px] text-gray-400 block">Quantity & Unit</span>
                        <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                          {activeDrawerActivity.quantity ? `${activeDrawerActivity.quantity} ${activeDrawerActivity.unit || ''}` : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-400 block">Activity Date</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">
                          {activeDrawerActivity.activity_date || 'Nov 1, 2026'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-gray-200 dark:border-[#1E4336]">
                      <div className="flex items-center gap-1.5 text-gray-500 mb-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="font-semibold">{activeDrawerActivity.location || 'Main Campus Canteen Area'}</span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed bg-white dark:bg-[#0B231B] p-3 rounded-xl border border-gray-200 dark:border-[#1E4336]">
                        {activeDrawerActivity.statement || 'No detailed statement provided.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section C: Dynamic Points Calculation Preview (Connected to MySQL Rules Engine) */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F0FDF4] border-emerald-200'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                      Points Award Preview (Live MySQL Rule)
                    </span>
                    {pointsPreview?.rule_version && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        Rule v{pointsPreview.rule_version}
                      </span>
                    )}
                  </div>

                  {previewLoading ? (
                    <div className="py-3 text-center text-xs text-gray-500">Calculating reward from MySQL rules...</div>
                  ) : pointsPreview ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-gray-900 dark:text-white">
                            {pointsPreview.activity_name}
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                            Method: {pointsPreview.reward_method === 'quantity_based' ? 'Quantity-Based' : 'Fixed'}
                            {pointsPreview.reward_method === 'quantity_based' ? ` (${pointsPreview.points_per_unit} pts/${pointsPreview.unit})` : ` (${pointsPreview.fixed_points} pts)`}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                            +{pointsPreview.calculated_points} pts
                          </span>
                          <span className="text-[10px] text-gray-400 block">
                            {pointsPreview.is_capped ? 'Capped at Max' : 'To be awarded'}
                          </span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-white dark:bg-[#0B231B] border border-emerald-100 dark:border-[#1E4336] text-[11px] font-mono text-emerald-800 dark:text-emerald-300">
                        {pointsPreview.calculation_details}
                      </div>

                      {pointsPreview.maximum_points && (
                        <p className="text-[10px] text-gray-500">
                          Max points cap: {pointsPreview.maximum_points} pts
                          {pointsPreview.minimum_quantity ? ` • Min quantity: ${pointsPreview.minimum_quantity} ${pointsPreview.unit}` : ''}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 rounded-xl">
                      Standard fixed points will be awarded upon approval.
                    </div>
                  )}
                </div>

                {/* Section D: Evidence */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400">
                      Evidence Uploads
                    </span>
                    {activeDrawerActivity.photo_url && (
                      <span className="text-[10px] font-bold text-emerald-600">1 Photo</span>
                    )}
                  </div>

                  {activeDrawerActivity.photo_url ? (
                    <div className="space-y-2">
                      <div
                        onClick={() => setExpandedImage(resolveMediaUrl(activeDrawerActivity.photo_url))}
                        className="rounded-xl overflow-hidden border border-gray-200 dark:border-[#1E4336] max-h-56 bg-black flex items-center justify-center cursor-pointer group relative"
                      >
                        <img
                          src={resolveMediaUrl(activeDrawerActivity.photo_url)}
                          alt="Activity Evidence"
                          className="w-full h-full object-cover group-hover:scale-102 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity gap-1.5">
                          <Eye className="w-4 h-4" />
                          <span>Click to enlarge full photo</span>
                        </div>
                      </div>
                    </div>
                  ) : !isPhotoRequired(activeDrawerActivity.category_id) ? (
                    <div className="p-4 rounded-xl bg-white dark:bg-[#0B231B] border border-gray-200 dark:border-[#1E4336] text-center text-xs text-gray-500">
                      <Check className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                      <p className="font-semibold text-gray-700 dark:text-gray-300">
                        No photo evidence required
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        This category (Sustainable Transport / Conservation) relies on telemetry and verification rules.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-center text-xs text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="w-5 h-5 mx-auto mb-1 text-amber-500" />
                      <p className="font-semibold">Photo required but not attached</p>
                    </div>
                  )}
                </div>

                {/* Section D: Previous Activity History */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400 block mb-2.5">
                    Student Activity History
                  </span>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-white dark:bg-[#0B231B] border border-gray-200 dark:border-[#1E4336]">
                      <span className="text-[10px] text-gray-400 block">Total</span>
                      <span className="font-bold text-sm text-[#172B22] dark:text-white">
                        {activeDrawerActivity.student_total_submissions || 1}
                      </span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-[#0B231B] border border-gray-200 dark:border-[#1E4336]">
                      <span className="text-[10px] text-emerald-600 block">Approved</span>
                      <span className="font-bold text-sm text-emerald-600">
                        {activeDrawerActivity.student_approved_submissions || 0}
                      </span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-[#0B231B] border border-gray-200 dark:border-[#1E4336]">
                      <span className="text-[10px] text-amber-600 block">Pending</span>
                      <span className="font-bold text-sm text-amber-600">
                        {activeDrawerActivity.student_pending_submissions || 1}
                      </span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-[#0B231B] border border-gray-200 dark:border-[#1E4336]">
                      <span className="text-[10px] text-rose-600 block">Rejected</span>
                      <span className="font-bold text-sm text-rose-600">
                        {activeDrawerActivity.student_rejected_submissions || 0}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section E: Fraud & Risk Assessment */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-emerald-600" />
                      Verification Risk Assessment
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeDrawerActivity.risk_level === 'High Risk'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : activeDrawerActivity.risk_level === 'Medium Risk'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}>
                      {activeDrawerActivity.risk_level || 'Low Risk'}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {activeDrawerActivity.risk_flags && activeDrawerActivity.risk_flags.length > 0
                      ? `Notices: ${activeDrawerActivity.risk_flags.join(', ')}`
                      : 'No duplicate submission or abnormal metric threshold detected.'}
                  </p>
                </div>
              </div>

              {/* Drawer Footer Actions (Matching Reference Buttons) */}
              <div className="p-6 border-t border-gray-100 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] sticky bottom-0 z-10 space-y-3">
                {/* Modals for Approve / Reject / Edit Confirmation */}
                {confirmApproveModal && (
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-xs text-emerald-800 dark:text-emerald-200">
                        Confirm Approval & Award Points
                      </h4>
                      <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                        +{pointsPreview?.calculated_points != null ? pointsPreview.calculated_points : (activeDrawerActivity.points_awarded || 0)} Eco Points
                      </span>
                    </div>
                    <textarea
                      value={adminNoteInput}
                      onChange={(e) => setAdminNoteInput(e.target.value)}
                      placeholder="Optional administrator note for the student..."
                      rows={2}
                      className="w-full p-2 text-xs rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#071F17] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleApprove}
                        disabled={actionLoading}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-xs"
                      >
                        {actionLoading ? 'Approving...' : 'Confirm Approval'}
                      </button>
                      <button
                        onClick={() => setConfirmApproveModal(false)}
                        className="px-3 py-2 rounded-xl border border-gray-300 text-xs text-gray-600 hover:bg-gray-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {confirmRejectModal && (
                  <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 space-y-3">
                    <h4 className="font-bold text-xs text-rose-800 dark:text-rose-200">
                      Rejection Reason (Required)
                    </h4>
                    <textarea
                      value={rejectionReasonInput}
                      onChange={(e) => setRejectionReasonInput(e.target.value)}
                      placeholder="Please specify why this submission is being rejected..."
                      rows={2}
                      className="w-full p-2 text-xs rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#071F17] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleReject}
                        disabled={actionLoading}
                        className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shadow-xs"
                      >
                        {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
                      </button>
                      <button
                        onClick={() => setConfirmRejectModal(false)}
                        className="px-3 py-2 rounded-xl border border-gray-300 text-xs text-gray-600 hover:bg-gray-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {confirmCorrectionModal && (
                  <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 space-y-3">
                    <h4 className="font-bold text-xs text-amber-800 dark:text-amber-200">
                      Request Student Correction (Required)
                    </h4>
                    <textarea
                      value={correctionInstructionsInput}
                      onChange={(e) => setCorrectionInstructionsInput(e.target.value)}
                      placeholder="Explain what the student needs to edit or re-upload..."
                      rows={2}
                      className="w-full p-2 text-xs rounded-xl border border-amber-200 dark:border-amber-800 bg-white dark:bg-[#071F17] focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleRequestCorrection}
                        disabled={actionLoading}
                        className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer shadow-xs"
                      >
                        {actionLoading ? 'Sending...' : 'Send Correction Request'}
                      </button>
                      <button
                        onClick={() => setConfirmCorrectionModal(false)}
                        className="px-3 py-2 rounded-xl border border-gray-300 text-xs text-gray-600 hover:bg-gray-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Primary Action Buttons (Approve, Reject, Request Edit) */}
                {!confirmApproveModal && !confirmRejectModal && !confirmCorrectionModal && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setConfirmApproveModal(true)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve</span>
                    </button>

                    <button
                      onClick={() => setConfirmRejectModal(true)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors"
                    >
                      <X className="w-4 h-4" />
                      <span>Reject</span>
                    </button>

                    <button
                      onClick={() => setConfirmCorrectionModal(true)}
                      className={`flex-1 py-2.5 px-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer transition-colors ${
                        isDarkMode
                          ? 'border-[#1E4336] bg-[#071F17] hover:bg-[#122E23] text-gray-200'
                          : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Request Edit</span>
                    </button>

                    <button
                      onClick={handleMarkFlagged}
                      title="Flag for additional investigation"
                      className="p-2.5 rounded-xl border border-purple-300 dark:border-purple-800 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 cursor-pointer"
                    >
                      <AlertTriangle className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full Photo Preview Modal */}
      {expandedImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="relative max-w-3xl w-full bg-black rounded-3xl overflow-hidden border border-gray-700 shadow-2xl">
            <button
              onClick={() => setExpandedImage(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/20 text-white hover:bg-white/40 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={expandedImage}
              alt="Expanded Evidence"
              className="w-full max-h-[80vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
