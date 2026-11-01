import React, { useState, useEffect } from 'react';
import { Flag, Plus, Edit, Users, Calendar, Target, CheckCircle2, Clock, XCircle, AlertCircle, X } from 'lucide-react';
import { fetchAdminCampaignsApi, createAdminCampaignApi, updateAdminCampaignApi } from '../../services/admin';

export default function CampaignManagementView({ isDarkMode = false }) {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal for Create / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Cleanup');
  const [formStatus, setFormStatus] = useState('Upcoming');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formOrganizer, setFormOrganizer] = useState('');
  const [formTarget, setFormTarget] = useState('100');
  const [formGoal, setFormGoal] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminCampaignsApi();
      if (res.success) {
        setCampaigns(res.campaigns || []);
      }
    } catch (err) {
      console.error('Failed to load campaigns:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const handleOpenCreate = () => {
    setEditingCampaign(null);
    setFormTitle('');
    setFormCategory('Cleanup');
    setFormStatus('Upcoming');
    setFormStartDate(new Date().toISOString().split('T')[0]);
    setFormEndDate('');
    setFormTime('09:00 AM - 12:00 PM');
    setFormLocation('Main Quadrangle');
    setFormOrganizer('EcoTrack Campus Green Team');
    setFormTarget('100');
    setFormGoal('');
    setFormDesc('');
    setFormError('');
    setShowModal(true);
  };

  const handleOpenEdit = (camp) => {
    setEditingCampaign(camp);
    setFormTitle(camp.title);
    setFormCategory(camp.category);
    setFormStatus(camp.status);
    setFormStartDate(camp.start_date || '');
    setFormEndDate(camp.end_date || '');
    setFormTime(camp.time || '');
    setFormLocation(camp.location || '');
    setFormOrganizer(camp.organizer || '');
    setFormTarget(String(camp.target_participants || 100));
    setFormGoal(camp.impact_goal || '');
    setFormDesc(camp.description || '');
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formTitle.trim()) {
      setFormError('Please enter a campaign title.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingCampaign) {
        const res = await updateAdminCampaignApi(editingCampaign.campaign_id, {
          title: formTitle.trim(),
          status: formStatus,
          description: formDesc.trim(),
          targetParticipants: parseInt(formTarget, 10) || 100,
          impactGoal: formGoal.trim(),
        });
        if (res.success) {
          setShowModal(false);
          await loadCampaigns();
          window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
        } else {
          setFormError(res.error || 'Failed to update campaign.');
        }
      } else {
        const res = await createAdminCampaignApi({
          title: formTitle.trim(),
          category: formCategory,
          status: formStatus,
          startDate: formStartDate,
          endDate: formEndDate || formStartDate,
          time: formTime,
          location: formLocation,
          organizer: formOrganizer,
          targetParticipants: parseInt(formTarget, 10) || 100,
          impactGoal: formGoal.trim(),
          description: formDesc.trim(),
        });
        if (res.success) {
          setShowModal(false);
          await loadCampaigns();
          window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
        } else {
          setFormError(res.error || 'Failed to create campaign.');
        }
      }
    } catch (err) {
      setFormError('Network error submitting campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              Institutional Programs
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
            Campaign Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Organize official campus sustainability drives, manage volunteer goals, and review deliverable achievements
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Launch New Campaign</span>
        </button>
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map((camp) => (
          <div
            key={camp.campaign_id}
            className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  camp.status === 'Active'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : camp.status === 'Upcoming'
                    ? 'bg-blue-500/15 text-blue-500'
                    : camp.status === 'Completed'
                    ? 'bg-amber-500/15 text-amber-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}>
                  {camp.status}
                </span>
                <button
                  onClick={() => handleOpenEdit(camp)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white border border-transparent hover:border-gray-200 transition-colors cursor-pointer"
                  title="Edit Campaign"
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
              </div>

              <h3 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
                {camp.title}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-4 leading-relaxed">
                {camp.description || 'Campus community environmental initiative.'}
              </p>

              <div className="flex flex-col gap-2 text-xs text-gray-600 dark:text-gray-300 pt-3 border-t border-gray-100 dark:border-[#1E4336]/60">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Target Enrollment:</span>
                  <span className="font-semibold">{camp.target_participants} students</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Enrolled Volunteers:</span>
                  <span className="font-bold text-teal-600 dark:text-teal-400">{camp.participantsCount || 0} students</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Verified Activities:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{camp.verifiedActivities || 0} actions</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-[#1E4336]/60 flex items-center justify-between text-[11px] text-gray-400">
              <span>{camp.start_date}</span>
              <span className="truncate max-w-[140px] text-right">{camp.location}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal for Create/Edit Campaign */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="max-w-lg w-full p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-2xl relative text-xs">
            <button
              onClick={() => setShowModal(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              {editingCampaign ? 'Edit Campaign Configuration' : 'Create Campus Campaign'}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
              Configure parameters, verification targets, and dates stored in MySQL
            </p>

            {formError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-rose-600 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <div>
                <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Campaign Title</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Campus Waste Segregation Drive"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Category</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                  >
                    <option value="Cleanup">Cleanup</option>
                    <option value="Plantation">Plantation</option>
                    <option value="Conservation">Conservation</option>
                    <option value="Waste & Recycling">Waste & Recycling</option>
                    <option value="Energy & Water">Energy & Water</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                  >
                    <option value="Upcoming">Upcoming</option>
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Start Date</label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                  />
                </div>
                <div>
                  <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Target Participants</label>
                  <input
                    type="number"
                    value={formTarget}
                    onChange={(e) => setFormTarget(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Impact Goal</label>
                <input
                  type="text"
                  value={formGoal}
                  onChange={(e) => setFormGoal(e.target.value)}
                  placeholder="e.g. Segregate 300+ kg of recyclable campus waste"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 dark:text-gray-300 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Describe campaign goals and student participation instructions..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-gray-200 dark:border-[#1E4336]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 dark:border-[#1E4336] text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingCampaign ? 'Update Campaign' : 'Publish Campaign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
