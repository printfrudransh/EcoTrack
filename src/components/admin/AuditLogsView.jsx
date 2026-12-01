import React, { useState, useEffect } from 'react';
import { ShieldCheck, Search, Filter, RotateCcw, ChevronLeft, ChevronRight, CheckCircle, Edit3, Award, AlertTriangle, UserCheck } from 'lucide-react';
import { fetchAuditLogsApi } from '../../services/admin';

export default function AuditLogsView({ isDarkMode = false }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [actionFilter, setActionFilter] = useState('All');
  const [targetFilter, setTargetFilter] = useState('All');
  const [search, setSearch] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await fetchAuditLogsApi({
        page,
        limit: 15,
        actionType: actionFilter,
        targetType: targetFilter,
        search,
      });
      if (res.success) {
        setLogs(res.logs || []);
        setTotalPages(res.pagination?.totalPages || 1);
        setTotal(res.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [page, actionFilter, targetFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadLogs();
  };

  const getActionBadge = (type) => {
    if (type?.includes('APPROVE')) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">Approved</span>;
    }
    if (type?.includes('REJECT')) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500">Rejected</span>;
    }
    if (type?.includes('CAMPAIGN')) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-600 dark:text-teal-400">Campaign</span>;
    }
    if (type?.includes('POINTS')) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-500">Points</span>;
    }
    if (type?.includes('RESOLVE')) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">Resolved</span>;
    }
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-500/15 text-gray-500">{type}</span>;
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
              Institutional Governance
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
            System Audit Logs
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Cryptographically tracked records of all administrative approvals, modifications, and system events
          </p>
        </div>
        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 bg-white dark:bg-[#0B231B] px-4 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] shadow-xs">
          Total Logged Actions: <span className="text-teal-600 dark:text-teal-400 font-bold">{total}</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-wrap items-center justify-between gap-4 text-xs">
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-sm">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search descriptions, target IDs, admins..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 text-xs focus:outline-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-gray-500 dark:text-gray-400">Action:</span>
            <select
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 font-medium cursor-pointer"
            >
              <option value="All">All Actions</option>
              <option value="APPROVE_ACTIVITY">Approve Activity</option>
              <option value="REJECT_ACTIVITY">Reject Activity</option>
              <option value="UPDATE_CAMPAIGN">Update Campaign</option>
              <option value="CREATE_CAMPAIGN">Create Campaign</option>
              <option value="ADJUST_POINTS">Adjust Points</option>
              <option value="RESOLVE_REPORT">Resolve Report</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-gray-500 dark:text-gray-400">Target:</span>
            <select
              value={targetFilter}
              onChange={(e) => { setTargetFilter(e.target.value); setPage(1); }}
              className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 font-medium cursor-pointer"
            >
              <option value="All">All Targets</option>
              <option value="activity">Activities</option>
              <option value="report">Reports</option>
              <option value="campaign">Campaigns</option>
              <option value="points">Points</option>
            </select>
          </div>

          <button
            onClick={() => { setActionFilter('All'); setTargetFilter('All'); setSearch(''); setPage(1); }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white border border-gray-200 dark:border-[#1E4336] transition-colors cursor-pointer"
            title="Reset Filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Timestamp</th>
              <th className="pb-3">Action Type</th>
              <th className="pb-3">Target Reference</th>
              <th className="pb-3">Description</th>
              <th className="pb-3 text-right">Administrator Responsible</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/60">
            {logs.length === 0 ? (
              <tr>
                <td colSpan="5" className="py-8 text-center text-gray-400">
                  No audit log entries matching criteria.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/40 transition-colors">
                  <td className="py-3.5 text-gray-400 whitespace-nowrap font-mono text-[11px]">
                    {new Date(log.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="py-3.5 whitespace-nowrap">{getActionBadge(log.actionType)}</td>
                  <td className="py-3.5 font-mono font-bold text-gray-700 dark:text-gray-300">{log.targetId}</td>
                  <td className="py-3.5 text-gray-800 dark:text-gray-200 font-medium max-w-md">{log.description}</td>
                  <td className="py-3.5 text-right font-semibold text-gray-600 dark:text-gray-400">
                    {log.adminName || 'System Admin'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-[#1E4336] mt-4 text-xs">
          <span className="text-gray-400">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#122E23] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] disabled:opacity-40 hover:bg-gray-50 dark:hover:bg-[#122E23] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
