import React, { useState, useEffect } from 'react';
import { Flag, Calendar, Users, Award, CheckCircle, Clock, XCircle, ChevronRight, Target } from 'lucide-react';
import BarChart from '../charts/BarChart';
import DoughnutChart from '../charts/DoughnutChart';
import { fetchCampaignAnalyticsApi } from '../../../services/admin';

export default function CampaignPerformanceAnalytics({ isDarkMode = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchCampaignAnalyticsApi();
      if (res.success) {
        setData(res);
        if (res.campaigns?.length > 0 && !selectedCampaignId) {
          setSelectedCampaignId(res.campaigns[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load campaign analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const kpis = data?.kpis || {
    totalCampaigns: 0,
    upcoming: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    totalRegisteredParticipants: 0,
  };

  const campaigns = data?.campaigns || [];
  const selectedCampaign = campaigns.find(c => c.id === selectedCampaignId) || campaigns[0];

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            Overview Analytics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
          Campaign Performance Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Detailed metrics, volunteer enrollments, and verified environmental deliverables per campus initiative
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-gray-400 block">Total Campaigns</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
            {kpis.totalCampaigns}
          </div>
          <span className="text-[10px] text-gray-400">All registered drives</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block">Active Drives</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400 mt-1">
            {kpis.active}
          </div>
          <span className="text-[10px] text-emerald-500 font-medium">Currently underway</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-blue-500 block">Upcoming</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-blue-500 mt-1">
            {kpis.upcoming}
          </div>
          <span className="text-[10px] text-gray-400">Scheduled initiatives</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-amber-500 block">Completed</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-amber-500 mt-1">
            {kpis.completed}
          </div>
          <span className="text-[10px] text-gray-400">Concluded successfully</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-rose-500 block">Cancelled</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-rose-500 mt-1">
            {kpis.cancelled}
          </div>
          <span className="text-[10px] text-gray-400">Not held</span>
        </div>

        <div className="p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <span className="text-[11px] font-semibold text-purple-500 block">Total Participants</span>
          <div className="text-2xl font-extrabold font-['Outfit'] text-purple-500 mt-1">
            {kpis.totalRegisteredParticipants}
          </div>
          <span className="text-[10px] text-gray-400">Enrolled volunteers</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Campaign Participation
          </h2>
          <p className="text-xs text-gray-400 mb-4">Total enrolled participants per initiative</p>
          <BarChart data={data?.campaignParticipation || []} unit="students" yAxisLabel="Students" height={220} barColor="#0F766E" />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              Campaign Status Breakdown
            </h2>
            <p className="text-xs text-gray-400 mb-4">Proportion of campus campaigns by active lifecycle stage</p>
            <DoughnutChart data={data?.statusDistribution || []} size={170} centerLabel="Drives" />
          </div>
        </div>
      </div>

      {/* Individual Campaign Inspector */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-100 dark:border-[#1E4336]">
          <div>
            <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Campaign Performance Inspector
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Select an individual initiative to review verified participation, progress target, and deliverable metrics
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Select Campaign:</span>
            <select
              value={selectedCampaignId || ''}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-semibold text-xs text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({c.status})
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedCampaign ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Details & Progress */}
            <div className="lg:col-span-2 flex flex-col gap-5">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    selectedCampaign.status === 'Active'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                      : selectedCampaign.status === 'Upcoming'
                      ? 'bg-blue-500/15 text-blue-500 border border-blue-500/30'
                      : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                  }`}>
                    {selectedCampaign.status}
                  </span>
                  <span className="text-xs font-medium text-gray-400">{selectedCampaign.category}</span>
                </div>
                <h3 className="text-xl font-bold font-['Outfit'] text-gray-900 dark:text-white">
                  {selectedCampaign.title}
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                  {selectedCampaign.description}
                </p>
              </div>

              {/* Target & Progress Bar */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071813] border border-gray-200/60 dark:border-[#1E4336]">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold text-gray-700 dark:text-gray-300">Volunteer Enrollment Target</span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                    {selectedCampaign.registeredParticipants} / {selectedCampaign.targetParticipants} enrolled ({selectedCampaign.progressPercentage}%)
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-gray-200 dark:bg-[#1E3A2E] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                    style={{ width: `${Math.min(100, selectedCampaign.progressPercentage)}%` }}
                  />
                </div>
              </div>

              {/* Goal & Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-gray-100 dark:border-[#1E4336] bg-white dark:bg-[#0B231B]">
                  <span className="text-[10px] text-gray-400 block font-semibold uppercase tracking-wider mb-1">
                    Impact Goal
                  </span>
                  <p className="font-medium text-gray-800 dark:text-gray-200">
                    {selectedCampaign.impactGoal || 'Campus community engagement'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-gray-100 dark:border-[#1E4336] bg-white dark:bg-[#0B231B]">
                  <span className="text-[10px] text-gray-400 block font-semibold uppercase tracking-wider mb-1">
                    Event Schedule & Location
                  </span>
                  <p className="font-medium text-gray-800 dark:text-gray-200">
                    {selectedCampaign.startDate} &bull; {selectedCampaign.location}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Col: Verified Achievement Cards */}
            <div className="flex flex-col gap-3">
              <div className="p-4 rounded-2xl border border-emerald-200/60 dark:border-[#1E4336] bg-emerald-50/50 dark:bg-[#071813]">
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 block">
                  Registered Participants
                </span>
                <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-950 dark:text-emerald-200 mt-1">
                  {selectedCampaign.registeredParticipants}
                </div>
                <span className="text-[10px] text-emerald-600/80 mt-1 block">Students voluntarily enrolled</span>
              </div>

              <div className="p-4 rounded-2xl border border-blue-200/60 dark:border-[#1E4336] bg-blue-50/50 dark:bg-[#071813]">
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 block">
                  Associated Approved Submissions
                </span>
                <div className="text-2xl font-extrabold font-['Outfit'] text-blue-950 dark:text-blue-200 mt-1">
                  {selectedCampaign.approvedActivities}
                </div>
                <span className="text-[10px] text-blue-600/80 mt-1 block">Verified activity submissions</span>
              </div>

              <div className="p-4 rounded-2xl border border-teal-200/60 dark:border-[#1E4336] bg-teal-50/50 dark:bg-[#071813]">
                <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 block">
                  Verified Deliverable Quantity
                </span>
                <div className="text-2xl font-extrabold font-['Outfit'] text-teal-950 dark:text-teal-200 mt-1">
                  {selectedCampaign.verifiedImpactQuantity}
                </div>
                <span className="text-[10px] text-teal-600/80 mt-1 block">Supported by approved database records</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-gray-400 text-xs">
            No campaign selected.
          </div>
        )}
      </div>
    </div>
  );
}
