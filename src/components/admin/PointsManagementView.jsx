import React, { useState, useEffect } from 'react';
import { Award, Plus, Minus, Search, ShieldCheck, X } from 'lucide-react';
import { fetchPointsRosterApi, adjustUserPointsApi } from '../../services/admin';

export default function PointsManagementView({ isDarkMode = false }) {
  const [users, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal for Adjustment
  const [selectedUser, setSelectedUser] = useState(null);
  const [pointsChange, setPointsChange] = useState('50');
  const [adjustmentType, setAdjustmentType] = useState('add'); // 'add' | 'deduct'
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  const loadPointsRoster = async () => {
    setLoading(true);
    try {
      const res = await fetchPointsRosterApi();
      if (res.success) {
        setUsersList(res.users || []);
      }
    } catch (err) {
      console.error('Failed to load points roster:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPointsRoster();
  }, []);

  const handleOpenAdjust = (u, defaultType = 'add') => {
    setSelectedUser(u);
    setAdjustmentType(defaultType);
    setPointsChange(defaultType === 'add' ? '50' : '20');
    setReason('');
    setModalError('');
    setModalSuccess('');
  };

  const handleSaveAdjustment = async (e) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');

    if (!reason.trim()) {
      setModalError('Please specify an official reason for the points adjustment.');
      return;
    }

    const val = parseInt(pointsChange, 10);
    if (isNaN(val) || val <= 0) {
      setModalError('Please enter a valid positive number of points.');
      return;
    }

    const finalPoints = adjustmentType === 'add' ? val : -val;

    setSubmitting(true);
    try {
      const res = await adjustUserPointsApi({
        userId: selectedUser.user_id,
        pointsChange: finalPoints,
        reason: reason.trim(),
      });

      if (res.success) {
        setModalSuccess(res.message);
        window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
        setTimeout(async () => {
          setSelectedUser(null);
          await loadPointsRoster();
        }, 1200);
      } else {
        setModalError(res.error || 'Failed to adjust points.');
      }
    } catch (err) {
      setModalError('Network error recording points adjustment.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    return (
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              Rewards Governance
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
            Points Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Audit student Eco Points balances, award bonus points for exceptional initiatives, or apply deductions
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search student by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] text-gray-800 dark:text-gray-200 text-xs focus:outline-emerald-500 shadow-xs"
          />
        </div>
      </div>

      {/* Points Table */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Student Name</th>
              <th className="pb-3">Department</th>
              <th className="pb-3">Activity Verified Points</th>
              <th className="pb-3">Manual Adjustments</th>
              <th className="pb-3 font-bold text-gray-900 dark:text-white">Total Eco Points</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/60">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="6" className="py-8 text-center text-gray-400">
                  No student records found.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr key={u.user_id} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/40 transition-colors">
                  <td className="py-3.5 font-bold text-gray-900 dark:text-white">
                    <div>{u.full_name}</div>
                    <div className="text-[10px] text-gray-400 font-normal">{u.email}</div>
                  </td>
                  <td className="py-3.5 text-gray-600 dark:text-gray-300">{u.department || 'General Campus'}</td>
                  <td className="py-3.5 font-semibold text-emerald-600 dark:text-emerald-400">
                    +{u.activityPoints} pts
                  </td>
                  <td className="py-3.5 text-gray-500">
                    {u.manualAdjustments !== 0 ? (
                      <span className={u.manualAdjustments > 0 ? 'text-teal-600 font-semibold' : 'text-rose-500 font-semibold'}>
                        {u.manualAdjustments > 0 ? `+${u.manualAdjustments}` : u.manualAdjustments} pts
                      </span>
                    ) : (
                      '0 pts'
                    )}
                  </td>
                  <td className="py-3.5 font-extrabold text-base font-['Outfit'] text-gray-900 dark:text-white">
                    {u.totalPoints} pts
                  </td>
                  <td className="py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenAdjust(u, 'add')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 font-semibold text-[11px] transition-colors cursor-pointer"
                      >
                        + Award
                      </button>
                      <button
                        onClick={() => handleOpenAdjust(u, 'deduct')}
                        className="px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 font-semibold text-[11px] transition-colors cursor-pointer"
                      >
                        - Deduct
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal for Points Adjustment */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="max-w-md w-full p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-2xl relative text-xs">
            <button
              onClick={() => setSelectedUser(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              {adjustmentType === 'add' ? 'Award Eco Points' : 'Deduct Eco Points'}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Student: <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedUser.full_name}</span> ({selectedUser.email})
            </p>

            {modalError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-rose-600 text-xs">
                {modalError}
              </div>
            )}

            {modalSuccess && (
              <div className="p-3 mb-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 text-emerald-600 text-xs">
                {modalSuccess}
              </div>
            )}

            <form onSubmit={handleSaveAdjustment} className="flex flex-col gap-3">
              <div>
                <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                  Points Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={pointsChange}
                  onChange={(e) => setPointsChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 font-bold text-sm"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">
                  Official Administrative Reason
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Special recognition for campus cleanup leadership, or correction of erroneous duplicate submission"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-gray-200 dark:border-[#1E4336]">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-5 py-2 rounded-xl text-white font-semibold cursor-pointer disabled:opacity-50 ${
                    adjustmentType === 'add' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {submitting ? 'Recording...' : adjustmentType === 'add' ? 'Confirm Award' : 'Confirm Deduction'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
