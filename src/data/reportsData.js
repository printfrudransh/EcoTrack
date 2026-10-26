/**
 * EcoTrack Environmental Issue Reporting Data Store
 *
 * Manages frontend-only issue reports, validation, local storage persistence,
 * and demonstration moderator workflow.
 */

export const REPORT_CATEGORIES = [
  'Garbage dumping or overflowing bins',
  'Waste mismanagement',
  'Water pollution',
  'Open waste burning',
  'Damaged trees or green spaces',
  'Water leakage',
  'Other',
];

export const REPORT_STATUSES = [
  'Pending',
  'Under Review',
  'In Progress',
  'Resolved',
  'Rejected',
];

const REPORTS_STORAGE_KEY = 'ecotrack_user_reports_v1';

export function getStoredReports() {
  try {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function saveNewReport(reportData) {
  try {
    const current = getStoredReports();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const newReport = {
      id: `ECO-REP-2026-${randomSuffix}`,
      title: reportData.title.trim(),
      category: reportData.category,
      description: reportData.description.trim(),
      location: reportData.location.trim() || 'College Campus',
      dateObserved: reportData.dateObserved || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      submittedAt: new Date().toISOString(),
      photoUrl: reportData.photoUrl || null,
      status: 'Pending',
      moderatorNotes: null,
      resolutionNote: null,
      rejectionReason: null,
      history: [
        {
          status: 'Pending',
          timestamp: new Date().toISOString(),
          note: 'Report submitted by campus member. Awaiting review.',
        },
      ],
    };

    const updated = [newReport, ...current];
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(updated));
    return newReport;
  } catch (e) {
    console.error('Error saving report:', e);
    return null;
  }
}

export function updateReportStatus(reportId, newStatus, { resolutionNote, rejectionReason, moderatorNote } = {}) {
  try {
    const current = getStoredReports();
    const updated = current.map((rep) => {
      if (rep.id === reportId) {
        const historyEntry = {
          status: newStatus,
          timestamp: new Date().toISOString(),
          note: resolutionNote || rejectionReason || moderatorNote || `Status changed to ${newStatus}`,
        };

        return {
          ...rep,
          status: newStatus,
          resolutionNote: resolutionNote || rep.resolutionNote,
          rejectionReason: rejectionReason || rep.rejectionReason,
          moderatorNotes: moderatorNote || rep.moderatorNotes,
          history: [...(rep.history || []), historyEntry],
        };
      }
      return rep;
    });

    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Error updating report status:', e);
    return getStoredReports();
  }
}

export function deleteReport(reportId) {
  try {
    const current = getStoredReports();
    const updated = current.filter((rep) => rep.id !== reportId);
    localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return getStoredReports();
  }
}
