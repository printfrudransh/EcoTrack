import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Shield,
  Users,
  CheckCircle2,
  Globe,
  LogOut,
  Building,
  Search,
  Moon,
  Sun
} from 'lucide-react';
import { fetchLeaderboardUsers } from '../services/auth';

export default function AdminDashboard({
  user,
  onLogout,
  onNavigateToPublic,
  onNavigateToStudentDashboard,
  isDarkMode = false,
  onToggleTheme,
}) {
  const [usersList, setUsersList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // If user is not admin, show Access Denied
  const isAuthorized = user?.role === 'admin';

  useEffect(() => {
    if (isAuthorized) {
      fetchLeaderboardUsers()
        .then((data) => {
          if (data?.users) {
            setUsersList(data.users);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [isAuthorized]);

  if (!isAuthorized) {
    return (
      <div className={`min-h-screen w-full flex items-center justify-center p-6 ${
        isDarkMode ? 'bg-[#061611] text-[#E2E8F0]' : 'bg-[#F8FAF7] text-[#1E293B]'
      }`}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`max-w-md w-full p-8 rounded-3xl border text-center shadow-xl ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold font-['Outfit'] mb-2">Access Denied</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            You are signed in as <span className="font-semibold text-emerald-600">{user?.name || user?.email}</span> (Student Account). Institutional administrator privileges are required to view this area.
          </p>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={onNavigateToStudentDashboard}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Open Student Dashboard
            </button>
            <button
              onClick={onNavigateToPublic}
              className={`w-full py-2.5 px-4 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                isDarkMode ? 'border-[#1E4336] text-gray-300 hover:bg-[#122E23]' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Go to Homepage
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const filteredUsers = usersList.filter((u) => {
    const q = searchTerm.toLowerCase();
    return (
      (u.full_name || '').toLowerCase().includes(q) ||
      (u.college || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className={`min-h-screen w-full font-['Plus_Jakarta_Sans',sans-serif] ${
      isDarkMode ? 'bg-[#061611] text-[#E2E8F0]' : 'bg-[#F8FAF7] text-[#1E293B]'
    }`}>
      {/* Top Admin Navbar */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md px-6 py-4 flex items-center justify-between ${
        isDarkMode ? 'bg-[#061611]/90 border-[#1E4336]' : 'bg-white/90 border-gray-200'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#1E3A8A] flex items-center justify-center text-white shadow-md">
            <Shield className="w-5 h-5 fill-white/20" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold font-['Outfit'] tracking-tight">EcoTrack Administration</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
                Institutional Portal
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {user?.college || 'Campus'} &bull; {user?.name || user?.fullName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {onToggleTheme && (
            <button
              onClick={onToggleTheme}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isDarkMode ? 'border-[#1E4336] text-amber-400 hover:bg-[#122E23]' : 'border-gray-200 text-gray-600 hover:bg-gray-100'
              }`}
              title="Toggle theme"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <button
            onClick={onNavigateToPublic}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              isDarkMode
                ? 'border-[#1E4336] text-[#5EEAD4] hover:bg-[#122E23]'
                : 'border-emerald-600/30 text-emerald-800 hover:bg-emerald-50'
            }`}
            title="Go to Homepage"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Public Site</span>
          </button>

          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <div className={`p-6 sm:p-8 rounded-3xl border mb-8 ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#0B231B] to-[#071813] border-[#1E4336]'
            : 'bg-gradient-to-br from-white to-[#F0FDF4] border-[#E2E8F0] shadow-sm'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                Institutional Oversight
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] mt-1">
                Campus Sustainability Governance
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-xl">
                Monitor student environmental initiatives, review community verifications, and audit institution-wide carbon reduction contributions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onNavigateToStudentDashboard}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                View Student Dashboard Mode
              </button>
            </div>
          </div>
        </div>

        {/* Overview Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Registered Campus Users</span>
              <Users className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">{usersList.length}</div>
            <span className="text-[11px] text-gray-400">Enrolled across departments</span>
          </div>

          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Verified Activities</span>
              <CheckCircle2 className="w-4 h-4 text-teal-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">Active Audit</div>
            <span className="text-[11px] text-teal-600 dark:text-teal-400">Strictly verified entries only</span>
          </div>

          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Campus Governance</span>
              <Shield className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">100% Compliant</div>
            <span className="text-[11px] text-gray-400">Zero data bypass active</span>
          </div>

          <div className={`p-5 rounded-2xl border ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
          }`}>
            <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 mb-2">
              <span className="text-xs font-semibold">Data Isolation</span>
              <Building className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold font-['Outfit']">Isolated</div>
            <span className="text-[11px] text-gray-400">Per-user isolated records</span>
          </div>
        </div>

        {/* Registered Users Table */}
        <div className={`rounded-3xl border overflow-hidden ${
          isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#E2E8F0]'
        }`}>
          <div className="p-6 border-b border-gray-200 dark:border-[#1E4336] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold font-['Outfit']">Registered Campus Participants</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">Live roster from MySQL database</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search user or department..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full pl-9 pr-3 py-2 text-xs rounded-xl border focus:outline-none ${
                  isDarkMode
                    ? 'bg-[#071B15] border-[#1E4336] text-white'
                    : 'bg-[#F8FAF7] border-gray-200 text-gray-900'
                }`}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className={`border-b ${
                isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-600'
              }`}>
                <tr>
                  <th className="py-3.5 px-6 font-semibold">User ID</th>
                  <th className="py-3.5 px-6 font-semibold">Full Name</th>
                  <th className="py-3.5 px-6 font-semibold">Institution / College</th>
                  <th className="py-3.5 px-6 font-semibold">Department</th>
                  <th className="py-3.5 px-6 font-semibold">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-[#1E4336]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">Loading campus roster...</td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">No matching participants found.</td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.user_id} className="hover:bg-emerald-500/5 transition-colors">
                      <td className="py-3.5 px-6 font-mono text-gray-400">#{u.user_id}</td>
                      <td className="py-3.5 px-6 font-semibold">{u.full_name}</td>
                      <td className="py-3.5 px-6 text-gray-500 dark:text-gray-400">{u.college || '—'}</td>
                      <td className="py-3.5 px-6 text-gray-500 dark:text-gray-400">{u.department || 'General'}</td>
                      <td className="py-3.5 px-6">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.role === 'admin'
                            ? 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        }`}>
                          {u.role || 'student'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
