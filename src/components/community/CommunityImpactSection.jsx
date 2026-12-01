import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Building2,
  ArrowUpDown,
  Users,
  Leaf,
  CheckCircle2,
  Flag,
  Eye,
  GitCompare,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { fetchCommunityStudentsApi } from '../../services/communityImpact';
import StudentContributionProfile from './StudentContributionProfile';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CommunityImpactSection({
  user,
  isDarkMode = false,
  onBackToLeaderboard,
}) {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [currentUserSummary, setCurrentUserSummary] = useState(null);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [sort, setSort] = useState('most_points'); // 'most_points' | 'most_activities' | 'campaigns' | 'name_asc'
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Selected student state
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [selectedMode, setSelectedMode] = useState('profile'); // 'profile' | 'compare'

  const isStudentUser = (user?.role || 'student').toLowerCase() === 'student';

  const loadStudents = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setIsRefreshing(true);

    const res = await fetchCommunityStudentsApi({ search, department, sort });
    if (res.success) {
      setStudents(res.students || []);
      if (Array.isArray(res.departments) && res.departments.length > 0) {
        setDepartments(res.departments);
      }
      if (res.currentUserSummary) {
        setCurrentUserSummary(res.currentUserSummary);
      }
      setError(null);
    } else if (!isSilent) {
      setError(res.error || 'Could not load community student profiles.');
    }

    setLoading(false);
    setIsRefreshing(false);
  }, [search, department, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStudents(false);
    }, 120);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  // Real-time synchronization on approval, submission, visibility, focus, and polling
  useEffect(() => {
    const refresh = () => loadStudents(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('ecotrack:data-updated', refresh);
    window.addEventListener('ecotrack:activity-status-changed', refresh);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 15000);

    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('ecotrack:data-updated', refresh);
      window.removeEventListener('ecotrack:activity-status-changed', refresh);
      clearInterval(intervalId);
    };
  }, [loadStudents]);

  const handleOpenStudent = (studentId, mode = 'profile') => {
    setSelectedStudentId(studentId);
    setSelectedMode(mode);
  };

  if (selectedStudentId) {
    return (
      <StudentContributionProfile
        key={`${selectedStudentId}-${selectedMode}`}
        studentId={selectedStudentId}
        initialMode={selectedMode}
        allStudents={students}
        onSelectStudent={handleOpenStudent}
        onBackToList={() => setSelectedStudentId(null)}
        onBackToLeaderboard={onBackToLeaderboard}
        isDarkMode={isDarkMode}
        isStudentUser={isStudentUser}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Your Verified Baseline Bar (for quick context before comparing) */}
      {currentUserSummary && isStudentUser && (
        <div
          className={`rounded-3xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs ${
            isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#EAF8EC] dark:bg-[#153A2A] text-[#16A34A] dark:text-[#4ADE80] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A] dark:text-[#4ADE80] block">
                Your Verified Baseline
              </span>
              <p className={`text-xs sm:text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                {currentUserSummary.fullName} ({currentUserSummary.department}) &bull;{' '}
                <strong>{currentUserSummary.approvedActivities}</strong> approved activities &bull;{' '}
                <strong>{Number(currentUserSummary.totalEcoPoints || 0).toLocaleString('en-IN')}</strong> Eco Points &bull;{' '}
                <strong>{currentUserSummary.campaignsParticipated}</strong> campaign{currentUserSummary.campaignsParticipated !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToLeaderboard}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
              isDarkMode
                ? 'bg-[#0D231C] border-[#1E4336] text-gray-200 hover:bg-[#153A2A]'
                : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Back to Leaderboard</span>
          </button>
        </div>
      )}

      {/* Search, Department Filter & Sort Bar */}
      <div
        className={`rounded-3xl border p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3.5 transition-colors ${
          isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
        }`}
      >
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students by name..."
            aria-label="Search students by name"
            className={`w-full pl-10 pr-4 py-2 rounded-xl text-xs sm:text-sm border outline-hidden transition-colors ${
              isDarkMode
                ? 'bg-[#0D231C] border-[#1E4336] text-white placeholder-gray-500 focus:border-[#16A34A]'
                : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:border-[#16A34A]'
            }`}
          />
        </div>

        {/* Filters & Sort */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-gray-400" />
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              aria-label="Filter by department"
              className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer outline-hidden ${
                isDarkMode
                  ? 'bg-[#0D231C] border-[#1E4336] text-gray-200'
                  : 'bg-gray-50 border-gray-200 text-gray-700'
              }`}
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-gray-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort community students"
              className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer outline-hidden ${
                isDarkMode
                  ? 'bg-[#0D231C] border-[#1E4336] text-gray-200'
                  : 'bg-gray-50 border-gray-200 text-gray-700'
              }`}
            >
              <option value="most_points">Sort: Highest Eco Points</option>
              <option value="most_activities">Sort: Most Approved Activities</option>
              <option value="campaigns">Sort: Most Campaigns</option>
              <option value="name_asc">Sort: Name (A–Z)</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => loadStudents(false)}
            disabled={isRefreshing}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDarkMode
                ? 'bg-[#153A2A] border-[#235841] text-gray-300 hover:text-white'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
            title="Refresh student list"
            aria-label="Refresh student list"
          >
            <RotateCcw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#16A34A]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs sm:text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && students.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className={`h-48 rounded-3xl border p-6 animate-pulse ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-gray-200'
              }`}
            />
          ))}
        </div>
      ) : students.length === 0 ? (
        /* Empty State */
        <div
          className={`rounded-3xl border p-12 text-center shadow-xs ${
            isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
          }`}
        >
          <div
            className={`w-14 h-14 rounded-3xl mx-auto flex items-center justify-center mb-4 ${
              isDarkMode ? 'bg-[#0D231C] text-[#4ADE80]' : 'bg-[#EAF8EC] text-[#16A34A]'
            }`}
          >
            <Users className="w-7 h-7" />
          </div>
          <h3 className={`text-lg font-bold font-['Outfit'] mb-1 ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
            No matching student profiles found
          </h3>
          <p className="text-xs sm:text-sm text-gray-400 max-w-md mx-auto">
            Try clearing your search query or selecting &ldquo;All Departments&rdquo; to explore other students&apos; verified contributions.
          </p>
        </div>
      ) : (
        /* Student Contribution Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {students.map((student) => (
            <div
              key={student.userId}
              className={`rounded-3xl border p-6 shadow-xs flex flex-col justify-between transition-all hover:shadow-md ${
                isDarkMode
                  ? 'bg-[#122E23] border-[#1B4335] hover:border-[#2B6B52]'
                  : 'bg-white border-[#E5E9E5] hover:border-[#16A34A]/50'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#16A34A] to-[#0D9488] text-white flex items-center justify-center font-bold text-sm font-['Outfit'] shrink-0">
                      {getInitials(student.fullName)}
                    </div>
                    <div className="min-w-0">
                      <h3
                        className={`text-base font-bold font-['Outfit'] truncate ${
                          isDarkMode ? 'text-white' : 'text-[#0F392B]'
                        }`}
                        title={student.fullName}
                      >
                        {student.fullName}
                      </h3>
                      <span className="text-xs text-gray-400 block truncate" title={student.department}>
                        {student.department}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metrics Grid */}
                <div
                  className={`grid grid-cols-3 gap-2 p-3 rounded-2xl border mb-5 ${
                    isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-100'
                  }`}
                >
                  <div>
                    <span className="text-[10px] text-gray-400 font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />
                      Activities
                    </span>
                    <span className={`text-sm font-black font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                      {student.approvedActivities}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 font-medium flex items-center gap-1">
                      <Leaf className="w-3 h-3 text-[#16A34A]" />
                      Eco Points
                    </span>
                    <span className="text-sm font-black font-['Outfit'] text-[#16A34A] dark:text-[#4ADE80]">
                      {Number(student.totalEcoPoints || 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-400 font-medium flex items-center gap-1">
                      <Flag className="w-3 h-3 text-[#0284C7]" />
                      Campaigns
                    </span>
                    <span className={`text-sm font-black font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                      {student.campaignsParticipated}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenStudent(student.userId, 'profile')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Contribution</span>
                </button>

                {isStudentUser && (
                  <button
                    type="button"
                    onClick={() => handleOpenStudent(student.userId, 'compare')}
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#153A2A] border-[#235841] text-[#4ADE80] hover:bg-[#1E4D38]'
                        : 'bg-[#EAF8EC] border-[#C6EED0] text-[#15803D] hover:bg-[#DCFCE7]'
                    }`}
                    title={`Compare with ${student.fullName}`}
                  >
                    <GitCompare className="w-3.5 h-3.5" />
                    <span>Compare</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
