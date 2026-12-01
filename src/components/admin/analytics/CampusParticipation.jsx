import React, { useState, useEffect } from 'react';
import { Users, UserCheck, Flag, Award, TrendingUp } from 'lucide-react';
import BarChart from '../charts/BarChart';
import DoughnutChart from '../charts/DoughnutChart';
import AnalyticsFilters from '../AnalyticsFilters';
import { fetchParticipationAnalyticsApi } from '../../../services/admin';

export default function CampusParticipation({ isDarkMode = false }) {
  const [filters, setFilters] = useState({
    period: 'Monthly',
    department: 'All',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchParticipationAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load campus participation analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const kpis = data?.kpis || {
    totalStudents: 0,
    submittedStudents: 0,
    approvedStudents: 0,
    campaignStudents: 0,
    participationRate: 0,
  };

  const departmentBreakdown = data?.departmentBreakdown || [];
  const topStudents = data?.topStudents || [];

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
          Campus Participation
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Student enrollment, verified engagement ratios, and academic departmental leadership in campus sustainability
        </p>
      </div>

      {/* Filters */}
      <AnalyticsFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters({ period: 'Monthly', department: 'All' })}
        showCampaign={false}
        showDateRange={false}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Registered</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.totalStudents}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Active student accounts</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Submitted Activities</span>
            <UserCheck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.submittedStudents}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">At least 1 submission</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Approved Achievers</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-emerald-600 dark:text-emerald-400">
            {kpis.approvedStudents}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-medium">Verified environmental impact</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Campaign Volunteers</span>
            <Flag className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.campaignStudents}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Enrolled in official drives</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Participation Rate</span>
            <TrendingUp className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-teal-600 dark:text-teal-400">
            {kpis.participationRate}%
          </div>
          <span className="text-[10px] text-gray-400 mt-1 block">Approved / Registered × 100</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Department-wise Active Students
          </h2>
          <p className="text-xs text-gray-400 mb-4">Students with approved activities by department</p>
          <BarChart data={data?.departmentComparison || []} unit="students" yAxisLabel="Students" height={240} barColor="#059669" />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Approved Activities by Department
          </h2>
          <p className="text-xs text-gray-400 mb-4">Total verified sustainability actions submitted</p>
          <BarChart data={data?.departmentActivities || []} unit="activities" yAxisLabel="Activities" height={240} barColor="#0284C7" />
        </div>
      </div>

      {/* Department Breakdown Table */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-x-auto">
        <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
          Departmental Engagement Roster
        </h2>
        <p className="text-xs text-gray-400 mb-4">Detailed institutional breakdown of registered students vs verified activity</p>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Academic Department</th>
              <th className="pb-3">Registered Students</th>
              <th className="pb-3">Submitted Activities</th>
              <th className="pb-3">Approved Students</th>
              <th className="pb-3">Participation Rate</th>
              <th className="pb-3 text-right">Total Approved Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/60">
            {departmentBreakdown.map((d, idx) => (
              <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/40 transition-colors">
                <td className="py-3 font-bold text-gray-900 dark:text-white">{d.department}</td>
                <td className="py-3 text-gray-700 dark:text-gray-300">{d.totalStudents}</td>
                <td className="py-3 text-gray-700 dark:text-gray-300">{d.submittedStudents}</td>
                <td className="py-3 font-semibold text-emerald-600 dark:text-emerald-400">{d.approvedStudents}</td>
                <td className="py-3 font-bold text-teal-600 dark:text-teal-400">{d.participationRate}%</td>
                <td className="py-3 text-right font-bold text-gray-900 dark:text-white">{d.approvedActivities}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Most Active Students Table */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Campus Sustainability Champions
            </h2>
            <p className="text-xs text-gray-400">Leading student contributors based on verified activities and Eco Points</p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            Verified Roster
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
              <th className="pb-3">Student Contributor</th>
              <th className="pb-3">Department</th>
              <th className="pb-3">Approved Activities</th>
              <th className="pb-3">Campaign Participation</th>
              <th className="pb-3 text-right">Verified Eco Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/60">
            {topStudents.map((s, idx) => (
              <tr key={s.user_id || idx} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/40 transition-colors">
                <td className="py-3 font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center text-[11px] font-extrabold shrink-0">
                    {idx + 1}
                  </span>
                  <span>{s.full_name}</span>
                </td>
                <td className="py-3 text-gray-600 dark:text-gray-300">{s.department}</td>
                <td className="py-3 font-semibold text-emerald-600 dark:text-emerald-400">{s.approvedActivities} verified</td>
                <td className="py-3 text-gray-600 dark:text-gray-400">{s.campaignParticipation} drives</td>
                <td className="py-3 text-right font-extrabold text-teal-600 dark:text-teal-400 font-['Outfit'] text-sm">
                  {s.verifiedPoints} pts
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
