import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  Eye,
  MapPin,
  Maximize2,
  Download,
  X,
  FileText,
  Flame,
  Droplets,
  Trees,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import CampusBannerIllustration from './CampusBannerIllustration';
import {
  fetchAdminReportsApi,
  fetchReportStatsApi,
  updateReportStatusApi,
  fetchReportHistoryApi,
  fetchReportLocationSummaryApi,
} from '../../services/reports';
import { resolveMediaUrl } from '../../config/api';

// 7 Standard Environmental Report Categories
const REPORT_CATEGORIES_META = {
  'Garbage dumping / overflowing bins': {
    short: 'Garbage / Overflow',
    color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 dark:border-amber-800',
    chartColor: '#F59E0B',
    icon: Trash2,
  },
  'Waste mismanagement': {
    short: 'Waste Mismanagement',
    color: 'bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300 border-orange-300 dark:border-orange-800',
    chartColor: '#FB923C',
    icon: Trash2,
  },
  'Water leakage': {
    short: 'Water Leakage',
    color: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-300 border-cyan-300 dark:border-cyan-800',
    chartColor: '#06B6D4',
    icon: Droplets,
  },
  'Water pollution': {
    short: 'Water Pollution',
    color: 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border-blue-300 dark:border-blue-800',
    chartColor: '#3B82F6',
    icon: Droplets,
  },
  'Open waste burning': {
    short: 'Open Waste Burning',
    color: 'bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 border-rose-300 dark:border-rose-800',
    chartColor: '#EF4444',
    icon: Flame,
  },
  'Damaged trees / green spaces': {
    short: 'Damaged Greenery',
    color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
    chartColor: '#10B981',
    icon: Trees,
  },
  'Other': {
    short: 'Other Issues',
    color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-300 dark:border-gray-700',
    chartColor: '#9CA3AF',
    icon: AlertTriangle,
  },
};


export default function ReportsManagementView({ isDarkMode = false }) {
  // Statistics
  const [stats, setStats] = useState({
    totalReports: 0,
    pending: 0,
    underReview: 0,
    inProgress: 0,
    resolved: 0,
    rejected: 0,
    avgResolutionTime: '—',
    categoryBreakdown: [],
    locations: [],
  });

  // Reports data
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedDateRange, setSelectedDateRange] = useState('All Time');

  // Campus Location Overview State
  const [locationSummary, setLocationSummary] = useState([]);
  const [selectedLocationFilter, setSelectedLocationFilter] = useState(null);
  const [locationSort, setLocationSort] = useState('total'); // 'total' | 'pending'

  // Review Drawer state
  const [activeDrawerReport, setActiveDrawerReport] = useState(null);
  const [reportHistoryLogs, setReportHistoryLogs] = useState([]);
  const [drawerHistoryLoading, setDrawerHistoryLoading] = useState(false);

  // Status management in drawer
  const [editStatus, setEditStatus] = useState('In Progress');
  const [editPriority, setEditPriority] = useState('Medium');
  const [editAssignedTo, setEditAssignedTo] = useState('');
  const [editResolutionNote, setEditResolutionNote] = useState('');
  const [editRejectionReason, setEditRejectionReason] = useState('');
  const [editAdminNote, setEditAdminNote] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [actionError, setActionError] = useState('');

  // Image preview modal
  const [expandedImage, setExpandedImage] = useState(null);

  // Load data
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, repsData, locData] = await Promise.all([
        fetchReportStatsApi(),
        fetchAdminReportsApi('All', {
          status: selectedStatus,
          category: selectedCategory,
          search: searchTerm,
          dateRange: selectedDateRange,
        }),
        fetchReportLocationSummaryApi(),
      ]);

      if (statsData) {
        setStats(statsData);
      }
      if (repsData?.success) {
        setReports(repsData.reports || []);
      }
      if (Array.isArray(locData)) {
        setLocationSummary(locData);
      }
    } catch (err) {
      console.error('[Reports Management] loadData error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCategory, selectedStatus, selectedDateRange]);

  // Open drawer
  const handleOpenDrawer = async (rep) => {
    setActiveDrawerReport(rep);
    setEditStatus(rep.status);
    setEditPriority(rep.priority || 'Medium');
    setEditAssignedTo(rep.assigned_to || '');
    setEditResolutionNote(rep.resolution_note || '');
    setEditRejectionReason(rep.rejection_reason || '');
    setEditAdminNote(rep.admin_note || '');
    setActionError('');

    setDrawerHistoryLoading(true);
    try {
      const history = await fetchReportHistoryApi(rep.report_id);
      setReportHistoryLogs(history || []);
    } catch (err) {
      console.error('Failed to load report history:', err);
    } finally {
      setDrawerHistoryLoading(false);
    }
  };

  // Close drawer
  const handleCloseDrawer = () => {
    setActiveDrawerReport(null);
    setActionError('');
  };

  // Save report status
  const handleSaveStatus = async () => {
    if (!activeDrawerReport) return;
    setSavingStatus(true);
    setActionError('');

    if (editStatus === 'Resolved' && !editResolutionNote.trim()) {
      setActionError('A resolution note is required when marking a report as Resolved.');
      setSavingStatus(false);
      return;
    }

    if (editStatus === 'Rejected' && !editRejectionReason.trim()) {
      setActionError('A rejection reason is required when rejecting a report.');
      setSavingStatus(false);
      return;
    }

    try {
      const res = await updateReportStatusApi(activeDrawerReport.report_id, {
        status: editStatus,
        priority: editPriority,
        assignedTo: editAssignedTo.trim() || null,
        resolutionNote: editResolutionNote.trim(),
        rejectionReason: editRejectionReason.trim(),
        adminNote: editAdminNote.trim() || editResolutionNote.trim() || editRejectionReason.trim(),
      });

      if (res.success) {
        handleCloseDrawer();
        await loadData();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setActionError(res.error || 'Failed to update report status.');
      }
    } catch (err) {
      setActionError('Network error while updating report.');
    } finally {
      setSavingStatus(false);
    }
  };

  // Export filtered reports to CSV
  const handleExportCSV = () => {
    if (reports.length === 0) return;
    const headers = ['Report ID', 'Reference ID', 'Title', 'Category', 'Location', 'Reporter', 'Email', 'Observed Date', 'Status', 'Priority'];
    const rows = reports.map((r, idx) => [
      `RPT${String(r.report_id || idx + 1).padStart(3, '0')}`,
      `"${r.reference_id || ''}"`,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${r.category || ''}"`,
      `"${(r.location || '').replace(/"/g, '""')}"`,
      `"${r.student_name || ''}"`,
      `"${r.student_email || ''}"`,
      `"${r.date_observed || ''}"`,
      `"${r.status || ''}"`,
      `"${r.priority || 'Medium'}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ecotrack_campus_reports_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Client-side instant search & location filter
  const filteredReports = useMemo(() => {
    return reports.filter((rep) => {
      // Location filter if selected
      if (selectedLocationFilter) {
        const repLoc = (rep.location || '').trim();
        if (selectedLocationFilter === 'Location Not Specified') {
          if (repLoc && repLoc !== 'Location Not Specified') return false;
        } else {
          if (repLoc.toLowerCase() !== selectedLocationFilter.toLowerCase()) return false;
        }
      }

      const q = searchTerm.toLowerCase().trim();
      if (!q) return true;
      const refIdStr = (rep.reference_id || '').toLowerCase();
      const rptIdStr = `rpt${String(rep.report_id).padStart(3, '0')}`;
      return (
        rptIdStr.includes(q) ||
        refIdStr.includes(q) ||
        (rep.title || '').toLowerCase().includes(q) ||
        (rep.location || '').toLowerCase().includes(q) ||
        (rep.category || '').toLowerCase().includes(q) ||
        (rep.student_name || '').toLowerCase().includes(q)
      );
    });
  }, [reports, searchTerm, selectedLocationFilter]);

  // Format report ID (e.g. RPT001)
  const formatReportId = (id) => `RPT${String(id).padStart(3, '0')}`;

  // Helper for category pill
  const getCategoryBadge = (category) => {
    const meta = REPORT_CATEGORIES_META[category] || {
      short: category,
      color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300',
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.color}`}>
        {meta.short}
      </span>
    );
  };

  // Helper for status badge
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 border border-amber-300 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            Pending
          </span>
        );
      case 'In Progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-300 dark:border-blue-800">
            <RefreshCw className="w-3.5 h-3.5" />
            In Progress
          </span>
        );
      case 'Resolved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Resolved
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-400 border border-sky-300 dark:border-sky-800">
            <Eye className="w-3.5 h-3.5" />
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
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  // Sorted location summary based on locationSort
  const sortedLocationSummary = useMemo(() => {
    const list = [...locationSummary];
    if (locationSort === 'pending') {
      return list.sort((a, b) => b.pending - a.pending || b.totalReports - a.totalReports);
    }
    return list.sort((a, b) => b.totalReports - a.totalReports || b.pending - a.pending);
  }, [locationSummary, locationSort]);

  // Doughnut chart calculation for Reports by Category
  const categoryChartData = useMemo(() => {
    const list = stats.categoryBreakdown || [];
    const { slices } = list.reduce(
      (acc, item) => {
        const meta = REPORT_CATEGORIES_META[item.category] || { chartColor: '#10B981', short: item.category };
        const deg = (item.percentage / 100) * 360;
        acc.slices.push({
          ...item,
          shortName: meta.short,
          color: meta.chartColor,
          startDeg: acc.currentDeg,
          deg,
        });
        acc.currentDeg += deg;
        return acc;
      },
      { slices: [], currentDeg: 0 }
    );
    return slices;
  }, [stats.categoryBreakdown]);

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER BANNER (Matching Panel 2 Reference Image)                  */}
      {/* ========================================================================= */}
      <div className={`relative rounded-3xl border overflow-hidden p-6 sm:p-7 shadow-xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 max-w-xl">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold font-['Outfit'] text-[#172B22] dark:text-white tracking-tight">
                  Reports Management
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  Campus Hazards
                </span>
              </div>
              <p className="text-xs text-[#728078] dark:text-gray-400 mt-1">
                Monitor and resolve campus environmental issues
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
      {/* 2. SIX STATISTICS CARDS (Matching Panel 2 Reference Image)               */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-3.5">
        {/* Total Reports */}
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
              <FileText className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">All</span>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Total Reports</div>
          <div className="text-2xl font-black font-['Outfit'] text-[#172B22] dark:text-white mt-1">
            {stats.totalReports}
          </div>
        </button>

        {/* Pending */}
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
            {stats.pending > 0 && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />}
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Pending</div>
          <div className="text-2xl font-black font-['Outfit'] text-amber-600 dark:text-amber-400 mt-1">
            {stats.pending}
          </div>
        </button>

        {/* Under Review */}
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
              <Eye className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Under Review</div>
          <div className="text-2xl font-black font-['Outfit'] text-blue-600 dark:text-blue-400 mt-1">
            {stats.underReview}
          </div>
        </button>

        {/* In Progress */}
        <button
          onClick={() => setSelectedStatus('In Progress')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'In Progress'
              ? 'ring-2 ring-purple-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-purple-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <RefreshCw className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">In Progress</div>
          <div className="text-2xl font-black font-['Outfit'] text-purple-600 dark:text-purple-400 mt-1">
            {stats.inProgress}
          </div>
        </button>

        {/* Resolved */}
        <button
          onClick={() => setSelectedStatus('Resolved')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            selectedStatus === 'Resolved'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-emerald-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Resolved</div>
          <div className="text-2xl font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400 mt-1">
            {stats.resolved}
          </div>
        </button>

        {/* Rejected */}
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
      </div>

      {/* ========================================================================= */}
      {/* 3. MIDDLE SECTION: CAMPUS LOCATIONS MAP & REPORTS BY CATEGORY DOUGHNUT   */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Reports by Campus Location */}
        <div className={`p-6 rounded-3xl border shadow-xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
        }`}>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <h3 className="font-bold text-sm font-['Outfit'] text-[#172B22] dark:text-white">
                    Reports by Campus Location
                  </h3>
                </div>
                <p className="text-[11px] text-[#728078] dark:text-gray-400 mt-0.5">
                  Click a location row to filter the report directory below
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={locationSort}
                  onChange={(e) => setLocationSort(e.target.value)}
                  className={`text-[11px] font-medium px-2.5 py-1 rounded-xl border focus:outline-none focus:border-emerald-500 cursor-pointer ${
                    isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-700'
                  }`}
                >
                  <option value="total">Sort by Total Reports</option>
                  <option value="pending">Sort by Pending</option>
                </select>

                {selectedLocationFilter && (
                  <button
                    onClick={() => setSelectedLocationFilter(null)}
                    className="flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 dark:bg-rose-950/40 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                    title="Clear location filter"
                  >
                    <X className="w-3 h-3" />
                    <span>Clear Filter</span>
                  </button>
                )}
              </div>
            </div>

            {selectedLocationFilter && (
              <div className="mb-3 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                <span>
                  Filtering reports by location: <strong>{selectedLocationFilter}</strong>
                </span>
                <button
                  onClick={() => setSelectedLocationFilter(null)}
                  className="font-bold underline hover:no-underline ml-2 cursor-pointer"
                >
                  Show All Locations
                </button>
              </div>
            )}

            {/* Location Table */}
            <div className="overflow-x-auto rounded-2xl border border-gray-100 dark:border-[#1E4336] max-h-[290px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className={`sticky top-0 z-10 text-[10px] uppercase font-bold tracking-wider ${
                  isDarkMode ? 'bg-[#061D15] text-gray-400 border-b border-[#1E4336]' : 'bg-[#F8FAF7] text-[#728078] border-b border-[#DCEBDD]'
                }`}>
                  <tr>
                    <th className="py-2.5 px-3">Reported Location</th>
                    <th className="py-2.5 px-3 text-center">Total Reports</th>
                    <th className="py-2.5 px-2 text-center">Pending</th>
                    <th className="py-2.5 px-2 text-center">In Progress</th>
                    <th className="py-2.5 px-2 text-center">Resolved</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                  {sortedLocationSummary.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-gray-400">
                        No reported locations found
                      </td>
                    </tr>
                  ) : (
                    sortedLocationSummary.map((locItem) => {
                      const isSelected = selectedLocationFilter === locItem.location;
                      return (
                        <tr
                          key={locItem.location}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedLocationFilter(null);
                            } else {
                              setSelectedLocationFilter(locItem.location);
                            }
                          }}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-emerald-100/60 dark:bg-emerald-950/70 font-semibold'
                              : 'hover:bg-gray-50 dark:hover:bg-[#0E2D22]/60'
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5 truncate max-w-[170px]" title={locItem.location}>
                              <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-400'}`} />
                              <span className="truncate text-gray-900 dark:text-gray-100">
                                {locItem.location}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-gray-900 dark:text-white">
                            <span className="inline-block px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[11px]">
                              {locItem.totalReports}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            {locItem.pending > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-bold text-[10px]">
                                {locItem.pending}
                              </span>
                            ) : (
                              <span className="text-gray-300 dark:text-gray-600 text-[10px]">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            {locItem.inProgress > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-bold text-[10px]">
                                {locItem.inProgress}
                              </span>
                            ) : (
                              <span className="text-gray-300 dark:text-gray-600 text-[10px]">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-center">
                            {locItem.resolved > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold text-[10px]">
                                {locItem.resolved}
                              </span>
                            ) : (
                              <span className="text-gray-300 dark:text-gray-600 text-[10px]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100 dark:border-[#1E4336] text-[10px] text-gray-500">
            <span>
              {sortedLocationSummary.length} total campus location{sortedLocationSummary.length === 1 ? '' : 's'} reported
            </span>
            <span>
              {sortedLocationSummary.reduce((acc, l) => acc + l.totalReports, 0)} total reports logged
            </span>
          </div>
        </div>

        {/* Right Card: Reports by Category (Doughnut Chart matching Panel 2) */}
        <div className={`p-6 rounded-3xl border shadow-xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
        }`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm font-['Outfit'] text-[#172B22] dark:text-white">
              Reports by Category
            </h3>
            <span className="text-xs text-[#728078] dark:text-gray-400">
              Campus Distribution
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
            {/* SVG Circular Doughnut */}
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke={isDarkMode ? '#0E2D22' : '#E2E8F0'}
                  strokeWidth="14"
                />
                {stats.totalReports > 0 &&
                  categoryChartData.map((slice, i) => {
                    const circumference = 2 * Math.PI * 38;
                    const strokeDasharray = `${(slice.percentage / 100) * circumference} ${circumference}`;
                    const strokeDashoffset = -((slice.startDeg / 360) * circumference);
                    return (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="38"
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="14"
                        strokeDasharray={strokeDasharray}
                        strokeDashoffset={strokeDashoffset}
                        className="transition-all duration-500"
                      />
                    );
                  })}
              </svg>

              {/* Center Counter */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-3xl font-black font-['Outfit'] text-[#172B22] dark:text-white leading-none">
                  {stats.totalReports}
                </span>
                <span className="text-[10px] font-bold text-[#728078] dark:text-gray-400 mt-1 uppercase tracking-wider">
                  Reports
                </span>
              </div>
            </div>

            {/* Category Legend List with Counts and Percentages */}
            <div className="space-y-1.5 flex-1 min-w-[200px] text-xs">
              {(stats.categoryBreakdown || []).map((cat, idx) => {
                const meta = REPORT_CATEGORIES_META[cat.category] || { short: cat.category, chartColor: '#10B981' };
                return (
                  <div key={idx} className="flex items-center justify-between py-1 border-b border-gray-100 dark:border-[#1E4336] last:border-0">
                    <div className="flex items-center gap-2 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.chartColor }}
                      />
                      <span className="text-gray-700 dark:text-gray-300 font-medium truncate">
                        {meta.short}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-gray-900 dark:text-white">{cat.count}</span>
                      <span className="text-gray-400 text-[11px] w-8 text-right">{cat.percentage}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 mt-2 border-t border-gray-100 dark:border-[#1E4336] text-[11px] text-gray-500 text-center">
            Resolved average resolution time: <span className="font-bold text-emerald-600">{stats.avgResolutionTime}</span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. TOOLBAR: FILTERS AND SEARCH                                           */}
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
              placeholder="Search by report ID, title or location..."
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
            {Object.keys(REPORT_CATEGORIES_META).map((catName) => (
              <option key={catName} value={catName}>
                {catName}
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
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Rejected">Rejected</option>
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

          {/* Clear Filters */}
          {(selectedCategory !== 'All' || selectedStatus !== 'All' || selectedDateRange !== 'All Time' || searchTerm || selectedLocationFilter) && (
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSelectedStatus('All');
                setSelectedDateRange('All Time');
                setSearchTerm('');
                setSelectedLocationFilter(null);
              }}
              className="px-2.5 py-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg font-semibold transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Right side: Export CSV */}
        <button
          onClick={handleExportCSV}
          title="Export reports to CSV"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 5. REPORTS TABLE (Matching Panel 2 Reference Columns)                    */}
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
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Report ID</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Title</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Category</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Location</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Submitted</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Status</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading reports from MySQL...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <div className="max-w-sm mx-auto flex flex-col items-center">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
                        <AlertTriangle className="w-7 h-7" />
                      </div>
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                        {reports.length === 0 ? 'No environmental reports have been submitted yet.' : 'No reports found'}
                      </h3>
                      <p className="text-xs text-gray-400 mt-1">
                        {reports.length === 0 ? 'Submitted student environmental incident reports will appear here for review.' : 'There are currently no environmental reports matching your selected filters.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredReports.map((rep) => (
                  <tr
                    key={rep.report_id}
                    className="hover:bg-[#F3F8F0]/60 dark:hover:bg-[#0E2D22]/50 transition-colors"
                  >
                    {/* Report ID */}
                    <td className="py-3.5 px-5 font-mono font-bold text-gray-700 dark:text-gray-300">
                      {formatReportId(rep.report_id)}
                    </td>

                    {/* Title */}
                    <td className="py-3.5 px-5 font-bold text-[#172B22] dark:text-white max-w-xs truncate">
                      {rep.title}
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-5">
                      {getCategoryBadge(rep.category)}
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-5 text-gray-600 dark:text-gray-300">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate max-w-[160px]">{rep.location}</span>
                      </div>
                    </td>

                    {/* Submitted Date */}
                    <td className="py-3.5 px-5 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      {rep.date_observed || (rep.created_at ? new Date(rep.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Oct 31, 2026')}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-5">
                      {getStatusBadge(rep.status)}
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-5 text-right">
                      <button
                        onClick={() => handleOpenDrawer(rep)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs shadow-xs cursor-pointer transition-colors"
                      >
                        <span>View</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. SLIDE-OVER REPORT REVIEW DRAWER                                       */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {activeDrawerReport && (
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
              {/* Header */}
              <div className="p-6 border-b border-gray-100 dark:border-[#1E4336] flex items-center justify-between sticky top-0 bg-white dark:bg-[#0B231B] z-10">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold font-['Outfit']">Report Details</h2>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                      {formatReportId(activeDrawerReport.report_id)}
                    </span>
                  </div>
                  <p className="text-xs text-[#728078] dark:text-gray-400 mt-0.5">
                    Ref ID: {activeDrawerReport.reference_id || `#${activeDrawerReport.report_id}`}
                  </p>
                </div>
                <button
                  onClick={handleCloseDrawer}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-6 flex-1">
                {/* Error Banner */}
                {actionError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}

                {/* Section A: Report Information */}
                <div className={`p-4 rounded-2xl border space-y-3 ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400">
                      Report Overview
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeDrawerReport.priority === 'Urgent'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : activeDrawerReport.priority === 'High'
                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                    }`}>
                      {activeDrawerReport.priority || 'Medium'} Priority
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-[#172B22] dark:text-white">
                      {activeDrawerReport.title}
                    </h3>
                    <div className="mt-1.5">
                      {getCategoryBadge(activeDrawerReport.category)}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200 dark:border-[#1E4336] text-xs">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Campus Location</span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        {activeDrawerReport.location}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Date Observed</span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200 block mt-0.5">
                        {activeDrawerReport.date_observed || 'Recent'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-200 dark:border-[#1E4336]">
                    <span className="text-[10px] text-gray-400 block mb-1">Description</span>
                    <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed bg-white dark:bg-[#0B231B] p-3 rounded-xl border border-gray-200 dark:border-[#1E4336]">
                      {activeDrawerReport.description}
                    </p>
                  </div>
                </div>

                {/* Section B: Reporter Information */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400 block mb-2.5">
                    Reporting Student
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0">
                      {(activeDrawerReport.student_name || 'Student')
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-[#172B22] dark:text-white">
                        {activeDrawerReport.student_name || `User #${activeDrawerReport.user_id}`}
                      </h4>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        {activeDrawerReport.department || 'BMSCE Student'} &bull; {activeDrawerReport.student_email || 'student@ecotrack.demo'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section C: Evidence Photo */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400 block mb-2">
                    Evidence Photo
                  </span>
                  {activeDrawerReport.photo_url ? (
                    <div
                      onClick={() => setExpandedImage(resolveMediaUrl(activeDrawerReport.photo_url))}
                      className="rounded-xl overflow-hidden border border-gray-200 dark:border-[#1E4336] max-h-56 bg-black flex items-center justify-center cursor-pointer group relative"
                    >
                      <img
                        src={resolveMediaUrl(activeDrawerReport.photo_url)}
                        alt="Report evidence"
                        className="w-full h-full object-cover group-hover:scale-102 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity gap-1.5">
                        <Eye className="w-4 h-4" />
                        <span>Click to view full photo</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-white dark:bg-[#0B231B] border border-gray-200 dark:border-[#1E4336] text-center text-xs text-gray-400">
                      No photograph was uploaded with this environmental report.
                    </div>
                  )}
                </div>

                {/* Section D: Status Management */}
                <div className={`p-4 rounded-2xl border space-y-3 ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400 block">
                    Institutional Resolution & Status
                  </span>

                  {/* Status & Priority Controls */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-[10px] font-bold text-gray-500 block mb-1">Status</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className={`w-full p-2 rounded-xl border text-xs font-semibold focus:outline-none focus:border-emerald-500 ${
                          isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-800'
                        }`}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Under Review">Under Review</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-gray-500 block mb-1">Priority</label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value)}
                        className={`w-full p-2 rounded-xl border text-xs font-semibold focus:outline-none focus:border-emerald-500 ${
                          isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-800'
                        }`}
                      >
                        <option value="Low">Low Priority</option>
                        <option value="Medium">Medium Priority</option>
                        <option value="High">High Priority</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                  </div>

                  {/* Assignment Field */}
                  <div className="text-xs">
                    <label className="text-[10px] font-bold text-gray-500 block mb-1">
                      Assign to Campus Maintenance / Department
                    </label>
                    <input
                      type="text"
                      value={editAssignedTo}
                      onChange={(e) => setEditAssignedTo(e.target.value)}
                      placeholder="e.g. BMS Campus Sanitation / Maintenance Crew"
                      className={`w-full p-2 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 ${
                        isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-800'
                      }`}
                    />
                  </div>

                  {/* Resolution Note (if Resolved) */}
                  {editStatus === 'Resolved' && (
                    <div className="text-xs space-y-1">
                      <label className="text-[10px] font-bold text-emerald-600 block">
                        Resolution Details (Required)
                      </label>
                      <textarea
                        value={editResolutionNote}
                        onChange={(e) => setEditResolutionNote(e.target.value)}
                        placeholder="Explain the corrective action taken to resolve this issue..."
                        rows={2}
                        className={`w-full p-2 rounded-xl border text-xs focus:outline-none ${
                          isDarkMode ? 'bg-[#0B231B] border-emerald-800 text-white' : 'bg-white border-emerald-300 text-gray-800'
                        }`}
                      />
                    </div>
                  )}

                  {/* Rejection Reason (if Rejected) */}
                  {editStatus === 'Rejected' && (
                    <div className="text-xs space-y-1">
                      <label className="text-[10px] font-bold text-rose-600 block">
                        Rejection Reason (Required)
                      </label>
                      <textarea
                        value={editRejectionReason}
                        onChange={(e) => setEditRejectionReason(e.target.value)}
                        placeholder="Explain why this report is rejected or invalid..."
                        rows={2}
                        className={`w-full p-2 rounded-xl border text-xs focus:outline-none ${
                          isDarkMode ? 'bg-[#0B231B] border-rose-800 text-white' : 'bg-white border-rose-300 text-gray-800'
                        }`}
                      />
                    </div>
                  )}

                  {/* Internal Admin Note */}
                  <div className="text-xs space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 block">
                      Internal Administrator Note
                    </label>
                    <textarea
                      value={editAdminNote}
                      onChange={(e) => setEditAdminNote(e.target.value)}
                      placeholder="Add internal notes visible to administrative personnel..."
                      rows={2}
                      className={`w-full p-2 rounded-xl border text-xs focus:outline-none ${
                        isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-800'
                      }`}
                    />
                  </div>
                </div>

                {/* Section E: Status History Timeline */}
                <div className={`p-4 rounded-2xl border ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#728078] dark:text-gray-400 block mb-2.5">
                    Status History & Audit Trail
                  </span>
                  {drawerHistoryLoading ? (
                    <div className="text-xs text-gray-400 py-3 text-center">Loading audit history...</div>
                  ) : reportHistoryLogs.length === 0 ? (
                    <div className="text-xs text-gray-400 py-2 text-center">No status changes recorded yet.</div>
                  ) : (
                    <div className="space-y-2.5">
                      {reportHistoryLogs.map((log) => (
                        <div key={log.history_id} className="text-xs flex items-start gap-2 border-l-2 border-emerald-500 pl-2.5 py-0.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-800 dark:text-gray-200">
                                {log.status}
                              </span>
                              <span className="text-[10px] text-gray-400">
                                by {log.reviewer_name || 'Admin'} &bull; {new Date(log.created_at).toLocaleString()}
                              </span>
                            </div>
                            {log.note && (
                              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{log.note}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Footer Save Button */}
              <div className="p-6 border-t border-gray-100 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] sticky bottom-0 z-10 flex items-center gap-3">
                <button
                  onClick={handleSaveStatus}
                  disabled={savingStatus}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs shadow-sm cursor-pointer transition-colors"
                >
                  {savingStatus ? 'Saving Status...' : 'Save & Update Report'}
                </button>
                <button
                  onClick={handleCloseDrawer}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#1E4336] text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Full Photo Modal */}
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
