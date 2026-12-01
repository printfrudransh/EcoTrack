import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  MapPin,
  Calendar,
  UploadCloud,
  X,
  CheckCircle2,
  Clock,
  XCircle,
  Send,
  ChevronDown,
  Leaf,
  Eye,
  ShieldCheck,
  Info
} from 'lucide-react';
import {
  REPORT_CATEGORIES,
  REPORT_STATUSES,
  getStoredReports
} from '../data/reportsData';
import {
  fetchMyReportsApi,
  submitReportApi,
  updateReportStatusApi
} from '../services/reports';
import confetti from 'canvas-confetti';
import { resolveMediaUrl } from '../config/api';

function normalizeReport(rep) {
  const rawDate = rep.date_observed || rep.dateObserved || rep.date || '';
  let formattedDate = rawDate;
  if (rawDate && typeof rawDate === 'string' && rawDate.includes('T')) {
    formattedDate = rawDate.slice(0, 10);
  }

  return {
    id: rep.reference_id || rep.referenceId || rep.report_id || rep.id,
    reportId: rep.report_id || rep.id,
    referenceId: rep.reference_id || rep.referenceId || rep.id,
    title: rep.title,
    category: rep.category,
    description: rep.description,
    location: rep.location,
    dateObserved: formattedDate,
    photoUrl: resolveMediaUrl(rep.photo_url || rep.photoUrl || null),
    status: rep.status || 'Pending',
    adminNote: rep.admin_note || rep.adminNote || '',
    resolutionNote: rep.resolution_note || rep.resolutionNote || '',
    rejectionReason: rep.rejection_reason || rep.rejectionReason || '',
    history: rep.history || [],
    createdAt: rep.created_at || rep.createdAt || null,
    updatedAt: rep.updated_at || rep.updatedAt || null,
    resolvedAt: rep.resolved_at || rep.resolvedAt || null,
  };
}

export default function ReportIssuePage({ user, onToast, isDarkMode = false }) {
  // Form State
  const [category, setCategory] = useState(REPORT_CATEGORIES[0]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('College Campus');
  const [dateObserved, setDateObserved] = useState(() => {
    return new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFileName, setPhotoFileName] = useState('');
  const [validationError, setValidationError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // My Reports & Filters
  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedReportForModal, setSelectedReportForModal] = useState(null);

  // Moderator State in Modal (available to authorized administrators)
  const [moderatorStatus, setModeratorStatus] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [moderatorError, setModeratorError] = useState('');

  const loadReports = async () => {
    try {
      const res = await fetchMyReportsApi();
      const rawList = res?.success && Array.isArray(res.reports)
        ? res.reports
        : (Array.isArray(res) ? res : null);
      if (rawList) {
        setReports(rawList.map(normalizeReport));
      } else {
        setReports(getStoredReports(user).map(normalizeReport));
      }
    } catch {
      setReports(getStoredReports(user).map(normalizeReport));
    }
  };

  useEffect(() => {
    loadReports();

    const handleFocus = () => loadReports();
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadReports();
      }
    };
    const handleDataUpdated = () => loadReports();

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('ecotrack:data-updated', handleDataUpdated);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadReports();
      }
    }, 15000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('ecotrack:data-updated', handleDataUpdated);
      clearInterval(interval);
    };
  }, [user]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setValidationError('Photo size must not exceed 5MB.');
        return;
      }
      if (!file.type.startsWith('image/')) {
        setValidationError('Please upload a valid image file (JPG, PNG, WebP).');
        return;
      }
      setPhotoFile(file);
      setPhotoFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoPreview(reader.result);
        setValidationError('');
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setPhotoFileName('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (!title.trim()) {
      setValidationError('Please enter a descriptive report title.');
      return;
    }
    if (title.trim().length < 5) {
      setValidationError('Title should be at least 5 characters long.');
      return;
    }
    if (!description.trim()) {
      setValidationError('Please provide a description of the environmental issue.');
      return;
    }
    if (!location.trim()) {
      setValidationError('Please specify the location or nearby campus landmark.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await submitReportApi({
        title: title.trim(),
        category,
        description: description.trim(),
        location: location.trim(),
        dateObserved,
      }, photoFile);

      if (res.success && res.report) {
        const normalized = normalizeReport(res.report);
        setReports((prev) => [normalized, ...prev.filter(r => r.id !== normalized.id)]);
        setTitle('');
        setDescription('');
        setLocation('College Campus');
        removePhoto();

        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 },
            colors: ['#22C55E', '#16A34A', '#86EFAC'],
          });
        } catch {}

        onToast?.({
          type: 'success',
          title: 'Report Submitted Successfully!',
          message: `Your reference ID is ${normalized.referenceId}. Status: Pending verification.`,
        });

        // Re-sync with MySQL and notify listeners
        loadReports();
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
      } else {
        setValidationError(res.error || 'Failed to submit report to server.');
      }
    } catch {
      setValidationError('A network error occurred while submitting your report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenReportModal = (rep) => {
    setSelectedReportForModal(rep);
    setModeratorStatus(rep.status);
    setResolutionNote(rep.resolutionNote || '');
    setRejectionReason(rep.rejectionReason || '');
    setModeratorError('');
  };

  const handleUpdateStatusSimulated = async () => {
    setModeratorError('');
    if (!selectedReportForModal) return;

    if (moderatorStatus === 'Resolved' && !resolutionNote.trim()) {
      setModeratorError('A resolution note is required when marking an issue as Resolved.');
      return;
    }

    if (moderatorStatus === 'Rejected' && !rejectionReason.trim()) {
      setModeratorError('A rejection reason is required when marking an issue as Rejected.');
      return;
    }

    const reportId = selectedReportForModal.reportId || selectedReportForModal.id;
    try {
      const res = await updateReportStatusApi(reportId, {
        status: moderatorStatus,
        resolutionNote: resolutionNote.trim(),
        rejectionReason: rejectionReason.trim(),
        adminNote: resolutionNote.trim() || rejectionReason.trim(),
      });

      if (res.success && res.report) {
        const normalized = normalizeReport(res.report);
        setReports((prev) => prev.map(r => (r.reportId === reportId || r.id === reportId) ? normalized : r));
        setSelectedReportForModal(normalized);
        onToast?.({
          type: 'info',
          title: 'Report Status Updated',
          message: `Report ${normalized.referenceId} is now marked as "${moderatorStatus}".`,
        });
      } else {
        setModeratorError(res.error || 'Failed to update status on server.');
      }
    } catch {
      setModeratorError('Failed to communicate with server.');
    }
  };

  const filteredReports = reports.filter((r) => {
    if (statusFilter === 'All') return true;
    return r.status === statusFilter;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Resolved':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#153A2A] text-[#4ADE80] border border-[#235841]'
              : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
          }`}>
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Resolved</span>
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
      case 'Under Review':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#132A3E] text-[#60A5FA] border border-[#1D4060]'
              : 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
          }`}>
            <Eye className="w-3.5 h-3.5" />
            <span>Under Review</span>
          </span>
        );
      case 'In Progress':
        return (
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
            isDarkMode
              ? 'bg-[#2B1B3D] text-[#C084FC] border border-[#432A60]'
              : 'bg-[#FAF5FF] text-[#9333EA] border border-[#E9D5FF]'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span>In Progress</span>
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
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">

      {/* Page Header */}
      <div className="mb-7">
        <span className="text-[11px] font-bold text-[#16A34A] tracking-[0.25em] uppercase font-['Outfit'] block mb-1.5">
          REPORT AN ISSUE
        </span>
        <div className="flex items-center gap-2 mb-2">
          <h1 className={`text-2xl sm:text-3xl lg:text-4xl font-extrabold font-['Outfit'] tracking-tight ${
            isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
          }`}>
            Help Us Keep Our Campus Clean & Green
          </h1>
          <Leaf className="w-6 h-6 text-[#16A34A] fill-[#16A34A]/20 flex-shrink-0" />
        </div>
        <p className={`text-xs sm:text-sm max-w-2xl font-medium ${
          isDarkMode ? 'text-[#94A3B8]' : 'text-[#475569]'
        }`}>
          Report waste dumping, water leakage, or environmental hazards around your campus or community for swift review and resolution.
        </p>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">

        {/* LEFT COLUMN: Report Submission Form */}
        <div className="lg:col-span-7">
          <div className={`rounded-3xl p-6 sm:p-7 border shadow-xs transition-colors ${
            isDarkMode
              ? 'bg-[#122E23] border-[#1B4335]'
              : 'bg-white border-[#E5E9E5]'
          }`}>
            <h2 className={`text-lg font-bold font-['Outfit'] mb-4 flex items-center gap-2 ${
              isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
            }`}>
              <AlertTriangle className="w-5 h-5 text-[#16A34A]" />
              <span>Submit an Environmental Report</span>
            </h2>

            {/* Validation Error Banner */}
            <AnimatePresence>
              {validationError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <span>{validationError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Category Dropdown */}
              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${
                  isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                }`}>
                  Issue Category *
                </label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border appearance-none outline-none transition-all pr-9 font-medium ${
                      isDarkMode
                        ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                        : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                    }`}
                  >
                    {REPORT_CATEGORIES.map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Title Input */}
              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${
                  isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                }`}>
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Overflowing dustbin near library"
                  className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all ${
                    isDarkMode
                      ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] placeholder:text-gray-500 focus:border-[#22C55E]'
                      : 'bg-white border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A]'
                  }`}
                  maxLength={100}
                  required
                />
              </div>

              {/* Description Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`block text-xs font-semibold ${
                    isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                  }`}>
                    Description *
                  </label>
                  <span className={`text-[11px] ${
                    description.length > 280 ? 'text-amber-500 font-bold' : 'text-gray-400'
                  }`}>
                    {description.length}/300
                  </span>
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 300))}
                  placeholder="Describe the issue, estimated severity, and any hazards observed..."
                  rows={3}
                  className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all resize-none ${
                    isDarkMode
                      ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] placeholder:text-gray-500 focus:border-[#22C55E]'
                      : 'bg-white border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A]'
                  }`}
                  required
                />
              </div>

              {/* Location & Date Observed Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Location */}
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${
                    isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                  }`}>
                    Location *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. Science Block C, Lawn 2"
                      className={`w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all ${
                        isDarkMode
                          ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                          : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                      }`}
                      required
                    />
                  </div>
                </div>

                {/* Date Observed */}
                <div>
                  <label className={`block text-xs font-semibold mb-1.5 ${
                    isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                  }`}>
                    Date Observed *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      value={dateObserved}
                      onChange={(e) => setDateObserved(e.target.value)}
                      placeholder="26 Oct 2026"
                      className={`w-full pl-9 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all ${
                        isDarkMode
                          ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                          : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                      }`}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Photo Evidence (Optional) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`block text-xs font-semibold ${
                    isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                  }`}>
                    Photo Evidence
                  </label>
                  <span className="text-[11px] text-gray-400">Optional • Max 5MB</span>
                </div>

                {photoPreview ? (
                  <div className={`relative rounded-2xl border p-3 flex items-center justify-between gap-3 ${
                    isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-gray-50 border-gray-200'
                  }`}>
                    <div className="flex items-center gap-3 overflow-hidden">
                      <img
                        src={photoPreview}
                        alt="Evidence preview"
                        className="w-14 h-14 rounded-xl object-cover border border-white/20 flex-shrink-0"
                      />
                      <div className="truncate">
                        <span className={`text-xs font-semibold block truncate ${
                          isDarkMode ? 'text-[#E2E8F0]' : 'text-gray-800'
                        }`}>
                          {photoFileName || 'Uploaded Photo'}
                        </span>
                        <span className="text-[11px] text-[#16A34A] block">
                          Image ready for submission
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className={`border-2 border-dashed rounded-2xl p-4 text-center transition-colors ${
                    isDarkMode
                      ? 'border-[#1E4336] hover:border-[#22C55E] bg-[#0D231C]/60'
                      : 'border-gray-200 hover:border-[#16A34A] bg-gray-50/60'
                  }`}>
                    <input
                      type="file"
                      id="report-photo-input"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <label
                      htmlFor="report-photo-input"
                      className="flex flex-col items-center justify-center cursor-pointer"
                    >
                      <UploadCloud className="w-7 h-7 text-[#16A34A] mb-1.5" />
                      <span className={`text-xs font-semibold ${
                        isDarkMode ? 'text-[#E2E8F0]' : 'text-gray-700'
                      }`}>
                        Upload photos of the issue
                      </span>
                      <span className="text-[11px] text-gray-400 mt-0.5">
                        JPG, PNG, or WebP up to 5MB
                      </span>
                      <span className="mt-2 text-xs font-semibold text-[#16A34A] bg-[#16A34A]/10 px-3 py-1 rounded-full border border-[#16A34A]/20">
                        Choose File
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:from-[#15803D] hover:to-[#166534] text-white font-bold text-sm tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      <span>Submitting Report...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Report</span>
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: My Reports */}
        <div className="lg:col-span-5">
          <div className={`rounded-3xl p-6 border shadow-xs h-full flex flex-col transition-colors ${
            isDarkMode
              ? 'bg-[#122E23] border-[#1B4335]'
              : 'bg-white border-[#E5E9E5]'
          }`}>

            {/* Header with Filter Dropdown */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-[#1E4336]">
              <div>
                <h2 className={`text-lg font-bold font-['Outfit'] ${
                  isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
                }`}>
                  My Reports
                </h2>
                <span className="text-xs text-gray-400">
                  {filteredReports.length} {filteredReports.length === 1 ? 'report' : 'reports'} logged
                </span>
              </div>

              {/* Filter */}
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={`text-xs font-semibold px-2.5 py-1.5 rounded-xl border appearance-none pr-7 outline-none cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0]'
                      : 'bg-gray-50 border-gray-200 text-gray-700'
                  }`}
                >
                  <option value="All">All Status</option>
                  {REPORT_STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Reports List or Clean Empty State */}
            {filteredReports.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center my-auto min-h-[300px]">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 ${
                  isDarkMode ? 'bg-[#0D231C] text-[#22C55E]' : 'bg-[#EAF8EC] text-[#16A34A]'
                }`}>
                  <Leaf className="w-8 h-8" />
                </div>
                <h3 className={`text-base font-bold font-['Outfit'] mb-1 ${
                  isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
                }`}>
                  {reports.length === 0 ? 'No reports submitted yet' : 'No matching reports'}
                </h3>
                <p className="text-xs text-gray-400 max-w-xs leading-relaxed">
                  {reports.length === 0
                    ? 'Help keep our campus clean and green by reporting an environmental issue using the form on the left.'
                    : `No reports currently match the "${statusFilter}" status filter.`}
                </p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[620px] pr-1">
                {filteredReports.map((rep) => (
                  <motion.div
                    key={rep.id}
                    onClick={() => handleOpenReportModal(rep)}
                    whileHover={{ y: -2 }}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                      isDarkMode
                        ? 'bg-[#0D231C]/80 border-[#1E4336] hover:border-[#22C55E]/60'
                        : 'bg-gray-50/70 border-gray-200/80 hover:border-[#16A34A]/50 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3 overflow-hidden">
                      {rep.photoUrl ? (
                        <img
                          src={rep.photoUrl}
                          alt={rep.title}
                          className="w-12 h-12 rounded-xl object-cover border border-white/20 flex-shrink-0"
                        />
                      ) : (
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          isDarkMode ? 'bg-[#153A2A] text-[#4ADE80]' : 'bg-[#EAF8EC] text-[#16A34A]'
                        }`}>
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                      )}

                      <div className="truncate">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[10px] font-mono text-gray-400 font-bold">
                            {rep.id}
                          </span>
                        </div>
                        <h4 className={`text-xs sm:text-sm font-bold truncate ${
                          isDarkMode ? 'text-[#E2E8F0]' : 'text-gray-800'
                        }`}>
                          {rep.title}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-1">
                          <span className="truncate max-w-[120px]">{rep.location}</span>
                          <span>•</span>
                          <span className="whitespace-nowrap">{rep.dateObserved}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 flex-shrink-0">
                      {getStatusBadge(rep.status)}
                      <span className="text-[10px] text-gray-400 hover:text-[#16A34A] flex items-center gap-0.5">
                        Details &gt;
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Local Demonstration Disclaimer */}
            <div className={`mt-auto pt-3 border-t text-[11px] flex items-center gap-2 ${
              isDarkMode ? 'border-[#1E4336] text-gray-400' : 'border-gray-100 text-gray-400'
            }`}>
              <Info className="w-3.5 h-3.5 flex-shrink-0 text-[#16A34A]" />
              <span>Frontend demo storage. Reports persist in your local browser session.</span>
            </div>

          </div>
        </div>

      </div>

      {/* Report Detail & Simulated Moderator Modal */}
      <AnimatePresence>
        {selectedReportForModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-2xl rounded-3xl p-6 sm:p-7 border shadow-2xl max-h-[90vh] flex flex-col ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335] text-[#E2E8F0]' : 'bg-white border-[#E5E9E5] text-gray-800'
              }`}
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between pb-4 border-b border-gray-100 dark:border-[#1E4336]">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-[#16A34A]">
                      {selectedReportForModal.id}
                    </span>
                    {getStatusBadge(selectedReportForModal.status)}
                  </div>
                  <h3 className={`text-xl font-bold font-['Outfit'] ${
                    isDarkMode ? 'text-white' : 'text-[#0F392B]'
                  }`}>
                    {selectedReportForModal.title}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedReportForModal(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#0D231C] text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto py-4 space-y-4">

                {/* Photo Preview if uploaded */}
                {selectedReportForModal.photoUrl && (
                  <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-[#1E4336] max-h-56 bg-black/10">
                    <img
                      src={selectedReportForModal.photoUrl}
                      alt={selectedReportForModal.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Details Grid */}
                <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl ${
                  isDarkMode ? 'bg-[#0D231C]' : 'bg-gray-50'
                }`}>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Category</span>
                    <span className="text-xs font-semibold">{selectedReportForModal.category}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Location</span>
                    <span className="text-xs font-semibold">{selectedReportForModal.location}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider block">Date Observed</span>
                    <span className="text-xs font-semibold">{selectedReportForModal.dateObserved}</span>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Detailed Statement
                  </h4>
                  <p className={`text-xs sm:text-sm leading-relaxed p-3.5 rounded-2xl border ${
                    isDarkMode ? 'bg-[#0D231C]/60 border-[#1E4336]' : 'bg-gray-50/70 border-gray-100'
                  }`}>
                    {selectedReportForModal.description}
                  </p>
                </div>

                {/* Resolution / Rejection Notes if set */}
                {selectedReportForModal.resolutionNote && (
                  <div className="p-3.5 rounded-2xl bg-green-50/80 dark:bg-green-950/40 border border-green-200 dark:border-green-900/60 text-xs">
                    <span className="font-bold text-[#16A34A] block mb-1">Resolution Note:</span>
                    <p className="text-gray-700 dark:text-gray-300">{selectedReportForModal.resolutionNote}</p>
                  </div>
                )}
                {selectedReportForModal.rejectionReason && (
                  <div className="p-3.5 rounded-2xl bg-red-50/80 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs">
                    <span className="font-bold text-red-600 dark:text-red-400 block mb-1">Rejection Reason:</span>
                    <p className="text-gray-700 dark:text-gray-300">{selectedReportForModal.rejectionReason}</p>
                  </div>
                )}

                {/* Status & Review Notes Section */}
                {user?.role === 'admin' ? (
                  <div className={`p-4 rounded-2xl border ${
                    isDarkMode
                      ? 'bg-[#0D231C] border-[#1E4336]'
                      : 'bg-[#F8FAF7] border-[#C6EED0]'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                      <span className="text-xs font-bold text-[#16A34A] uppercase tracking-wider font-['Outfit']">
                        Administrator Review & Status Control
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 mb-3">
                      Review submitted evidence and update report status with official notes.
                    </p>

                    {moderatorError && (
                      <div className="mb-3 p-2 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 text-xs flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{moderatorError}</span>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                          Update Status
                        </label>
                        <select
                          value={moderatorStatus}
                          onChange={(e) => setModeratorStatus(e.target.value)}
                          className={`w-full px-3 py-1.5 text-xs rounded-xl border outline-none font-medium ${
                            isDarkMode
                              ? 'bg-[#122E23] border-[#1E4336] text-white'
                              : 'bg-white border-gray-200 text-gray-800'
                          }`}
                        >
                          {REPORT_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>

                      {moderatorStatus === 'Resolved' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                            Resolution Note *
                          </label>
                          <input
                            type="text"
                            value={resolutionNote}
                            onChange={(e) => setResolutionNote(e.target.value)}
                            placeholder="e.g. Facilities cleaned and added dual-stream bins."
                            className={`w-full px-3 py-1.5 text-xs rounded-xl border outline-none ${
                              isDarkMode
                                ? 'bg-[#122E23] border-[#1E4336] text-white'
                                : 'bg-white border-gray-200 text-gray-800'
                            }`}
                          />
                        </div>
                      )}

                      {moderatorStatus === 'Rejected' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                            Rejection Reason *
                          </label>
                          <input
                            type="text"
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="e.g. Duplicate report already handled under ticket #4810."
                            className={`w-full px-3 py-1.5 text-xs rounded-xl border outline-none ${
                              isDarkMode
                                ? 'bg-[#122E23] border-[#1E4336] text-white'
                                : 'bg-white border-gray-200 text-gray-800'
                            }`}
                          />
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={handleUpdateStatusSimulated}
                          className="px-4 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-xs transition-colors cursor-pointer"
                        >
                          Save Status Change in MySQL
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={`p-4 rounded-2xl border ${
                    isDarkMode ? 'bg-[#0D231C]/60 border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider font-['Outfit']">
                          Official Status & Tracking
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-400">
                        Reference #{selectedReportForModal.referenceId || selectedReportForModal.id}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Report submitted to campus sustainability officers. Only authorized administrators can review and resolve campus environmental reports.
                    </p>
                    {selectedReportForModal.adminNote && !selectedReportForModal.resolutionNote && !selectedReportForModal.rejectionReason && (
                      <div className="mt-2.5 p-2 rounded-xl bg-gray-100 dark:bg-[#122E23] text-xs">
                        <span className="font-semibold block text-gray-700 dark:text-gray-300">Admin Note:</span>
                        <p className="text-gray-600 dark:text-gray-400 mt-0.5">{selectedReportForModal.adminNote}</p>
                      </div>
                    )}
                  </div>
                )}

              </div>

              {/* Modal Footer */}
              <div className="pt-3 border-t border-gray-100 dark:border-[#1E4336] flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedReportForModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-[#0D231C] text-gray-700 dark:text-gray-300 hover:bg-gray-200 cursor-pointer"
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
