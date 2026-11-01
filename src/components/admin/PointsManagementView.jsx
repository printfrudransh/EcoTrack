import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Award,
  Layers,
  History,
  TrendingUp,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RotateCcw,
  Eye,
  Edit,
  Download,
  Plus,
  Minus,
  X,
  User,
  Users,
  Calendar,
  Lock,
  Unlock,
  Megaphone,
  Check,
  Shield,
  HelpCircle,
  BarChart3,
  Flame,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
} from 'lucide-react';
import CampusBannerIllustration from './CampusBannerIllustration';
import {
  fetchPointsOverviewApi,
  fetchActivityPointRulesApi,
  fetchActivityPointRuleByIdApi,
  updateActivityPointRuleApi,
  fetchPointsTransactionsApi,
  createManualPointsAdjustmentApi,
  fetchAdminPointsLeaderboardApi,
  fetchCampaignRewardRulesApi,
  saveCampaignRewardRuleApi,
} from '../../services/adminPoints';
import { fetchAdminUsersApi } from '../../services/adminUsers';

export default function PointsManagementView({ isDarkMode = false }) {
  // Navigation Submenu: 'overview' | 'rules' | 'transactions' | 'adjustments' | 'campaigns' | 'leaderboard' | 'achievements'
  const [activeSubTab, setActiveSubTab] = useState('overview');

  // Overview Data State
  const [overviewStats, setOverviewStats] = useState(null);
  const [overviewCharts, setOverviewCharts] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Points Rules State
  const [rules, setRules] = useState([]);
  const [rulesLoading, setRulesLoading] = useState(false);
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleCategoryFilter, setRuleCategoryFilter] = useState('All');

  // Edit Rule Modal State
  const [editingRule, setEditingRule] = useState(null);
  const [editMethod, setEditMethod] = useState('fixed'); // 'fixed' | 'quantity_based'
  const [editFixedPoints, setEditFixedPoints] = useState(20);
  const [editPointsPerUnit, setEditPointsPerUnit] = useState(2.0);
  const [editUnit, setEditUnit] = useState('');
  const [editMaxPoints, setEditMaxPoints] = useState(100);
  const [editMinQty, setEditMinQty] = useState(1.0);
  const [editDailyLimit, setEditDailyLimit] = useState('');
  const [editWeeklyLimit, setEditWeeklyLimit] = useState('');
  const [editIsEnabled, setEditIsEnabled] = useState(true);
  const [editReason, setEditReason] = useState('');
  const [ruleSaving, setRuleSaving] = useState(false);
  const [ruleModalError, setRuleModalError] = useState('');
  const [ruleModalSuccess, setRuleModalSuccess] = useState('');

  // Rule Version History Drawer State
  const [historyRule, setHistoryRule] = useState(null);
  const [ruleHistoryList, setRuleHistoryList] = useState([]);
  const [ruleHistoryLoading, setRuleHistoryLoading] = useState(false);

  // Transactions Ledger State
  const [transactions, setTransactions] = useState([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('All');
  const [txSignFilter, setTxSignFilter] = useState('all');
  const [txDateRange, setTxDateRange] = useState('All Time');
  const [txPagination, setTxPagination] = useState({ total: 0, page: 1, limit: 25, pages: 1 });

  // Manual Adjustment State
  const [studentsList, setStudentsList] = useState([]);
  const [selectedStudentForAdj, setSelectedStudentForAdj] = useState('');
  const [adjType, setAdjType] = useState('add'); // 'add' | 'deduct'
  const [adjPoints, setAdjPoints] = useState(50);
  const [adjReason, setAdjReason] = useState('');
  const [adjSubmitting, setAdjSubmitting] = useState(false);
  const [adjSuccessMsg, setAdjSuccessMsg] = useState('');
  const [adjErrorMsg, setAdjErrorMsg] = useState('');

  // Campaign Bonuses State
  const [campaignRewardRules, setCampaignRewardRules] = useState([]);
  const [campRewardsLoading, setCampRewardsLoading] = useState(false);
  const [newCampId, setNewCampId] = useState('camp-cleanup-2026');
  const [newCampPoints, setNewCampPoints] = useState(50);
  const [newCampCondition, setNewCampCondition] = useState('verified_participation');
  const [campSaving, setCampSaving] = useState(false);

  // Leaderboard State
  const [leaderboardRows, setLeaderboardRows] = useState([]);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbPeriod, setLbPeriod] = useState('all'); // 'all' | 'monthly' | 'yearly'
  const [lbDept, setLbDept] = useState('All');

  // Load Overview Data
  const loadOverview = async () => {
    setOverviewLoading(true);
    try {
      const res = await fetchPointsOverviewApi();
      if (res.success) {
        setOverviewStats(res.stats);
        setOverviewCharts(res.charts);
      }
    } catch (err) {
      console.error('Failed to load points overview:', err);
    } finally {
      setOverviewLoading(false);
    }
  };

  // Load Rules
  const loadRules = async () => {
    setRulesLoading(true);
    try {
      const res = await fetchActivityPointRulesApi();
      if (res.success) {
        setRules(res.rules || []);
      }
    } catch (err) {
      console.error('Failed to load rules:', err);
    } finally {
      setRulesLoading(false);
    }
  };

  // Load Transactions
  const loadTransactions = async (page = 1) => {
    setTxLoading(true);
    try {
      const res = await fetchPointsTransactionsApi({
        search: txSearch,
        transactionType: txTypeFilter,
        signFilter: txSignFilter,
        dateRange: txDateRange,
        page,
        limit: 25,
      });
      if (res.success) {
        setTransactions(res.transactions || []);
        if (res.pagination) setTxPagination(res.pagination);
      }
    } catch (err) {
      console.error('Failed to load transactions:', err);
    } finally {
      setTxLoading(false);
    }
  };

  // Load Leaderboard
  const loadLeaderboard = async () => {
    setLbLoading(true);
    try {
      const res = await fetchAdminPointsLeaderboardApi({
        period: lbPeriod,
        department: lbDept,
      });
      if (res.success) {
        setLeaderboardRows(res.rankings || []);
      }
    } catch (err) {
      console.error('Failed to load leaderboard:', err);
    } finally {
      setLbLoading(false);
    }
  };

  // Load Campaign Reward Rules
  const loadCampaignRewardRules = async () => {
    setCampRewardsLoading(true);
    try {
      const res = await fetchCampaignRewardRulesApi();
      if (res.success) {
        setCampaignRewardRules(res.rewardRules || []);
      }
    } catch (err) {
      console.error('Failed to load campaign reward rules:', err);
    } finally {
      setCampRewardsLoading(false);
    }
  };

  // Initial student roster for adjustment dropdown
  useEffect(() => {
    fetchAdminUsersApi({ limit: 100 }).then(res => {
      if (res.success) setStudentsList(res.users || []);
    });
  }, []);

  // Trigger loads on subTab change
  useEffect(() => {
    if (activeSubTab === 'overview') loadOverview();
    else if (activeSubTab === 'rules') loadRules();
    else if (activeSubTab === 'transactions') loadTransactions(1);
    else if (activeSubTab === 'leaderboard') loadLeaderboard();
    else if (activeSubTab === 'campaigns') loadCampaignRewardRules();
  }, [activeSubTab]);

  useEffect(() => {
    if (activeSubTab === 'transactions') {
      const timer = setTimeout(() => loadTransactions(1), 200);
      return () => clearTimeout(timer);
    }
  }, [txSearch, txTypeFilter, txSignFilter, txDateRange]);

  useEffect(() => {
    if (activeSubTab === 'leaderboard') {
      loadLeaderboard();
    }
  }, [lbPeriod, lbDept]);

  // Open Edit Rule Modal
  const handleOpenEditRule = (rule) => {
    setEditingRule(rule);
    setEditMethod(rule.reward_method || 'fixed');
    setEditFixedPoints(rule.fixed_points || 20);
    setEditPointsPerUnit(parseFloat(rule.points_per_unit || 0));
    setEditUnit(rule.unit || '');
    setEditMaxPoints(rule.maximum_points || 100);
    setEditMinQty(parseFloat(rule.minimum_quantity || 0));
    setEditDailyLimit(rule.daily_limit || '');
    setEditWeeklyLimit(rule.weekly_limit || '');
    setEditIsEnabled(rule.is_enabled === 1 || rule.is_enabled === true);
    setEditReason('');
    setRuleModalError('');
    setRuleModalSuccess('');
  };

  // Save Rule Configuration to MySQL
  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!editingRule) return;

    if (!editReason.trim()) {
      setRuleModalError('Please specify an official reason for changing this points rule.');
      return;
    }

    setRuleSaving(true);
    setRuleModalError('');
    setRuleModalSuccess('');

    try {
      const payload = {
        rewardMethod: editMethod,
        fixedPoints: parseInt(editFixedPoints, 10),
        pointsPerUnit: parseFloat(editPointsPerUnit),
        unit: editUnit,
        maximumPoints: parseInt(editMaxPoints, 10),
        minimumQuantity: parseFloat(editMinQty),
        dailyLimit: editDailyLimit ? parseInt(editDailyLimit, 10) : null,
        weeklyLimit: editWeeklyLimit ? parseInt(editWeeklyLimit, 10) : null,
        isEnabled: editIsEnabled,
        changeReason: editReason.trim(),
      };

      const res = await updateActivityPointRuleApi(editingRule.rule_id, payload);
      if (res.success) {
        setRuleModalSuccess(res.message);
        setTimeout(async () => {
          setEditingRule(null);
          await loadRules();
        }, 1200);
      } else {
        setRuleModalError(res.error || 'Failed to update rule.');
      }
    } catch (err) {
      setRuleModalError('Network error saving rule to database.');
    } finally {
      setRuleSaving(false);
    }
  };

  // Open Rule Version History Drawer
  const handleOpenRuleHistory = async (rule) => {
    setHistoryRule(rule);
    setRuleHistoryLoading(true);
    try {
      const res = await fetchActivityPointRuleByIdApi(rule.rule_id);
      if (res.success) {
        setRuleHistoryList(res.history || []);
      }
    } catch (err) {
      console.error('Failed to load rule history:', err);
    } finally {
      setRuleHistoryLoading(false);
    }
  };

  // Submit Manual Points Adjustment
  const handleManualAdjustmentSubmit = async (e) => {
    e.preventDefault();
    setAdjSuccessMsg('');
    setAdjErrorMsg('');

    if (!selectedStudentForAdj) {
      setAdjErrorMsg('Please select a student.');
      return;
    }

    if (!adjReason.trim()) {
      setAdjErrorMsg('Please state a valid reason for this points adjustment.');
      return;
    }

    const numPoints = parseInt(adjPoints, 10);
    if (isNaN(numPoints) || numPoints <= 0) {
      setAdjErrorMsg('Points must be a positive integer.');
      return;
    }

    setAdjSubmitting(true);
    try {
      const res = await createManualPointsAdjustmentApi({
        userId: selectedStudentForAdj,
        pointsChange: numPoints,
        adjustmentType: adjType,
        reason: adjReason.trim(),
      });

      if (res.success) {
        setAdjSuccessMsg(res.message);
        setAdjReason('');
        // Refresh users roster & overview
        const usersRes = await fetchAdminUsersApi({ limit: 100 });
        if (usersRes.success) setStudentsList(usersRes.users || []);
      } else {
        setAdjErrorMsg(res.error || 'Failed to adjust points.');
      }
    } catch (err) {
      setAdjErrorMsg('Network error recording points adjustment.');
    } finally {
      setAdjSubmitting(false);
    }
  };

  // Save Campaign Reward Rule
  const handleSaveCampRule = async (e) => {
    e.preventDefault();
    setCampSaving(true);
    try {
      const res = await saveCampaignRewardRuleApi({
        campaignId: newCampId,
        rewardCondition: newCampCondition,
        points: parseInt(newCampPoints, 10),
      });
      if (res.success) {
        await loadCampaignRewardRules();
      }
    } catch (err) {
      console.error('Failed to save campaign rule:', err);
    } finally {
      setCampSaving(false);
    }
  };

  // CSV Export for Transactions Ledger
  const exportTransactionsCsv = () => {
    if (transactions.length === 0) return;
    const headers = ['TX ID', 'Student', 'Student ID', 'Department', 'Type', 'Delta', 'Reference', 'Calculation Details', 'Reason', 'Date'];
    const rows = transactions.map(t => [
      `"TX#${t.transaction_id}"`,
      `"${t.student_name || ''}"`,
      `"${t.student_id || ''}"`,
      `"${t.department || ''}"`,
      `"${t.transaction_type || ''}"`,
      t.points_delta,
      `"${t.reference_id || ''}"`,
      `"${t.calculation_details || ''}"`,
      `"${t.reason || ''}"`,
      `"${new Date(t.created_at).toLocaleString()}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ecotrack_points_ledger_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered Rules List
  const filteredRules = useMemo(() => {
    return rules.filter(r => {
      const matchCat = ruleCategoryFilter === 'All' || r.category_id === ruleCategoryFilter || r.category_name === ruleCategoryFilter;
      const matchSearch = !ruleSearch.trim() || r.activity_name.toLowerCase().includes(ruleSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [rules, ruleCategoryFilter, ruleSearch]);

  const selectedStudentObj = studentsList.find(s => String(s.user_id) === String(selectedStudentForAdj));

  return (
    <div className="w-full flex flex-col gap-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER BANNER MATCHING BOTANICAL DESIGN                            */}
      {/* ========================================================================= */}
      <div className={`relative overflow-hidden rounded-3xl border shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Campus Gamification Engine
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] tracking-tight text-[#172B22] dark:text-white">
            Eco Points Management
          </h1>
          <p className="text-xs sm:text-sm text-[#526359] dark:text-gray-300 mt-1">
            Configure sustainability rewards, manage student points and monitor campus-wide contributions.
          </p>
        </div>

        {/* Botanical Illustration Header */}
        <div className="w-full md:w-auto self-end md:self-center shrink-0">
          <CampusBannerIllustration />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SUBMENU TAB NAVIGATION                                                 */}
      {/* ========================================================================= */}
      <div className={`p-1.5 rounded-2xl border flex flex-wrap gap-1 shadow-2xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        {[
          { id: 'overview', label: 'Points Overview', icon: BarChart3 },
          { id: 'rules', label: 'Activity Points Rules', icon: Zap, highlight: true },
          { id: 'transactions', label: 'Points Transactions (Ledger)', icon: History },
          { id: 'adjustments', label: 'Manual Adjustments', icon: Edit },
          { id: 'campaigns', label: 'Campaign Bonuses', icon: Megaphone },
          { id: 'leaderboard', label: 'Leaderboard Rankings', icon: Award },
          { id: 'achievements', label: 'Reward Tiers', icon: Sparkles },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeSubTab === tab.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800/60'
            }`}
          >
            <tab.icon className={`w-3.5 h-3.5 ${activeSubTab === tab.id ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
            <span>{tab.label}</span>
            {tab.highlight && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: POINTS OVERVIEW                                                    */}
      {/* ========================================================================= */}
      {activeSubTab === 'overview' && (
        <div className="flex flex-col gap-6">
          {/* Top 6 KPI Statistic Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {/* 1. Total Points Awarded */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">Total Awarded</span>
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400">
                {overviewStats ? `${overviewStats.totalPointsAwarded.toLocaleString()} pts` : '—'}
              </div>
            </div>

            {/* 2. Awarded This Month */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">This Month</span>
                <div className="w-7 h-7 rounded-lg bg-teal-500/10 text-teal-600 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black font-['Outfit'] text-teal-600 dark:text-teal-400">
                {overviewStats ? `+${overviewStats.pointsAwardedThisMonth.toLocaleString()}` : '—'}
              </div>
            </div>

            {/* 3. Students With Points */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">With Points</span>
                <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-['Outfit'] text-blue-600 dark:text-blue-400">
                {overviewStats ? overviewStats.studentsWithPoints : '—'}
              </div>
            </div>

            {/* 4. Average Points / Student */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">Avg / Student</span>
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-['Outfit'] text-amber-600 dark:text-amber-400">
                {overviewStats ? `${overviewStats.averagePointsPerStudent} pts` : '—'}
              </div>
            </div>

            {/* 5. Campaign Bonus Points */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">Campaign Bonuses</span>
                <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-['Outfit'] text-purple-600 dark:text-purple-400">
                {overviewStats ? `${overviewStats.campaignBonusPoints} pts` : '—'}
              </div>
            </div>

            {/* 6. Reversed Points */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">Reversed</span>
                <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold font-['Outfit'] text-rose-600 dark:text-rose-400">
                {overviewStats ? `-${overviewStats.reversedPoints} pts` : '—'}
              </div>
            </div>
          </div>

          {/* Visual Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart 1: Points Awarded Over Time */}
            <div className={`p-6 rounded-3xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold font-['Outfit'] text-sm">Points Awarded Over Time</h3>
                  <p className="text-[11px] text-gray-400">Monthly net points ledger movements for {new Date().getFullYear()}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Current Year
                </span>
              </div>

              {overviewLoading || !overviewCharts ? (
                <div className="h-44 flex items-center justify-center text-xs text-gray-400">Loading chart...</div>
              ) : (
                <div className="h-44 flex items-end justify-between gap-1 pt-6 px-2 border-b border-gray-200 dark:border-gray-800">
                  {overviewCharts.monthlySeries.map((m, idx) => {
                    const maxEarned = Math.max(...overviewCharts.monthlySeries.map(s => s.earned), 100);
                    const heightPercent = Math.min(100, Math.max(8, (m.earned / maxEarned) * 100));

                    return (
                      <div key={m.month} className="flex-1 flex flex-col items-center gap-1 group relative">
                        <div
                          style={{ height: `${heightPercent}%` }}
                          className="w-full max-w-[20px] rounded-t-md bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:brightness-110 transition-all cursor-pointer"
                        />
                        <span className="text-[10px] text-gray-400">{m.month}</span>

                        {/* Tooltip */}
                        <div className="absolute -top-8 hidden group-hover:block bg-black/80 text-white text-[10px] px-2 py-0.5 rounded whitespace-nowrap z-20">
                          {m.earned} pts
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chart 2: Points Distribution by Category */}
            <div className={`p-6 rounded-3xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold font-['Outfit'] text-sm">Points Distribution by Category</h3>
                  <p className="text-[11px] text-gray-400">Verified sustainability activity categories</p>
                </div>
              </div>

              {overviewLoading || !overviewCharts ? (
                <div className="h-44 flex items-center justify-center text-xs text-gray-400">Loading breakdown...</div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {overviewCharts.categoryDistribution.map(cat => {
                    const totalCatPoints = overviewCharts.categoryDistribution.reduce((acc, c) => acc + c.points, 0) || 1;
                    const percent = Math.round((cat.points / totalCatPoints) * 100);

                    return (
                      <div key={cat.name} className="flex flex-col gap-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-700 dark:text-gray-300">{cat.name}</span>
                          <span className="font-bold text-gray-900 dark:text-white">{cat.points} pts ({percent}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            style={{ width: `${percent}%`, backgroundColor: cat.color }}
                            className="h-full rounded-full transition-all"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Top 5 Student Contributors Table */}
          {overviewCharts?.topContributors && (
            <div className={`p-6 rounded-3xl border shadow-xs ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold font-['Outfit'] text-sm">Top Campus Sustainability Leaders</h3>
                  <p className="text-[11px] text-gray-400">Students with highest verified Eco Points</p>
                </div>
                <button
                  onClick={() => setActiveSubTab('leaderboard')}
                  className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span>Full Leaderboard</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${isDarkMode ? 'bg-[#071B15] text-gray-400 border-[#1E4336]' : 'bg-[#F8FAF7] text-gray-600 border-[#DCEBDD]'}`}>
                    <tr>
                      <th className="py-2.5 px-3">Rank</th>
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3 text-center">Approved Activities</th>
                      <th className="py-2.5 px-3 text-right">Points Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                    {overviewCharts.topContributors.map((c, i) => (
                      <tr key={c.userId} className="hover:bg-emerald-500/5">
                        <td className="py-2.5 px-3 font-bold font-mono">#{i + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-gray-900 dark:text-white">{c.name} ({c.studentId})</td>
                        <td className="py-2.5 px-3 text-gray-500">{c.department}</td>
                        <td className="py-2.5 px-3 text-center font-bold text-teal-600">{c.approvedActivities}</td>
                        <td className="py-2.5 px-3 text-right font-black text-emerald-600 dark:text-emerald-400">{c.balance} pts</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ACTIVITY POINTS RULES (THE MOST IMPORTANT FEATURE)                 */}
      {/* ========================================================================= */}
      {activeSubTab === 'rules' && (
        <div className="flex flex-col gap-6">
          {/* Rules Banner Info */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 text-xs ${
            isDarkMode ? 'bg-emerald-950/30 border-emerald-800 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <span className="font-bold block">Dynamic Reward Engine</span>
                <span className="text-[11px] opacity-90">
                  Administrators can edit the points awarded for every sustainability activity. Changes persist in MySQL and automatically apply to future activity approvals. Historical awarded points remain strictly preserved.
                </span>
              </div>
            </div>
          </div>

          {/* Rules Toolbar */}
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search activity rule name..."
                value={ruleSearch}
                onChange={(e) => setRuleSearch(e.target.value)}
                className={`w-full pl-9 pr-4 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-900'
                }`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={ruleCategoryFilter}
                onChange={(e) => setRuleCategoryFilter(e.target.value)}
                className={`px-3 py-2 text-xs rounded-xl border focus:outline-none cursor-pointer ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-300' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
                }`}
              >
                <option value="All">All 5 Categories</option>
                <option value="Waste & Recycling">Waste & Recycling</option>
                <option value="Tree Planting & Biodiversity">Tree Planting & Biodiversity</option>
                <option value="Sustainable Transport">Sustainable Transport</option>
                <option value="Energy & Water Conservation">Energy & Water Conservation</option>
                <option value="Community & Awareness">Community & Awareness</option>
              </select>

              <button
                onClick={loadRules}
                className="p-2 rounded-xl border text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                title="Refresh Rules from MySQL"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Rules Table */}
          <div className={`rounded-3xl border overflow-hidden shadow-xs ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className={`border-b ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'
                }`}>
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">Activity Category</th>
                    <th className="py-3.5 px-4 font-semibold">Activity Name</th>
                    <th className="py-3.5 px-4 font-semibold">Reward Method</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Points Rule</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Max Cap</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Version</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                  {rulesLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">Loading configurable points rules from MySQL...</td>
                    </tr>
                  ) : filteredRules.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">No activity rules match this search.</td>
                    </tr>
                  ) : (
                    filteredRules.map(r => (
                      <tr key={r.rule_id} className="hover:bg-emerald-500/5 transition-colors">
                        {/* Category */}
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{r.category_name}</span>
                        </td>

                        {/* Activity Name */}
                        <td className="py-3.5 px-4 font-bold text-[#172B22] dark:text-white">
                          {r.activity_name}
                        </td>

                        {/* Reward Method */}
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            r.reward_method === 'quantity_based'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}>
                            {r.reward_method === 'quantity_based' ? 'Quantity-Based' : 'Fixed Reward'}
                          </span>
                        </td>

                        {/* Configured Points */}
                        <td className="py-3.5 px-4 text-right">
                          {r.reward_method === 'quantity_based' ? (
                            <span className="font-black text-blue-600 dark:text-blue-400 text-sm">
                              {r.points_per_unit} pts / {r.unit || 'unit'}
                            </span>
                          ) : (
                            <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                              {r.fixed_points} pts fixed
                            </span>
                          )}
                        </td>

                        {/* Max Cap */}
                        <td className="py-3.5 px-4 text-center text-gray-500 font-semibold">
                          {r.maximum_points} pts
                        </td>

                        {/* Version */}
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleOpenRuleHistory(r)}
                            className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:text-emerald-600 cursor-pointer"
                            title="View version history"
                          >
                            v{r.current_version}
                          </button>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            r.is_enabled
                              ? 'bg-emerald-500/15 text-emerald-600'
                              : 'bg-rose-500/15 text-rose-600'
                          }`}>
                            {r.is_enabled ? 'Enabled' : 'Disabled'}
                          </span>
                        </td>

                        {/* Action */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditRule(r)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Configure</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: POINTS TRANSACTIONS (CAMPUS SOURCE-OF-TRUTH LEDGER)                 */}
      {/* ========================================================================= */}
      {activeSubTab === 'transactions' && (
        <div className="flex flex-col gap-6">
          {/* Transactions Toolbar */}
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search student, TX ID, reference..."
                value={txSearch}
                onChange={(e) => setTxSearch(e.target.value)}
                className={`w-full pl-9 pr-4 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-900'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={txTypeFilter}
                onChange={(e) => setTxTypeFilter(e.target.value)}
                className={`px-3 py-2 text-xs rounded-xl border focus:outline-none cursor-pointer ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-300' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
                }`}
              >
                <option value="All">All Transaction Types</option>
                <option value="Activity Reward">Activity Reward</option>
                <option value="Campaign Bonus">Campaign Bonus</option>
                <option value="Manual Adjustment">Manual Adjustment</option>
                <option value="Reversal">Reversal</option>
              </select>

              <select
                value={txSignFilter}
                onChange={(e) => setTxSignFilter(e.target.value)}
                className={`px-3 py-2 text-xs rounded-xl border focus:outline-none cursor-pointer ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-300' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
                }`}
              >
                <option value="all">All Movements (+/-)</option>
                <option value="positive">Credits Only (+)</option>
                <option value="negative">Debits Only (-)</option>
              </select>

              <button
                onClick={exportTransactionsCsv}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Ledger CSV</span>
              </button>
            </div>
          </div>

          {/* Ledger Table */}
          <div className={`rounded-3xl border overflow-hidden shadow-xs ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className={`border-b ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'
                }`}>
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">TX ID</th>
                    <th className="py-3.5 px-4 font-semibold">Student</th>
                    <th className="py-3.5 px-4 font-semibold">Department</th>
                    <th className="py-3.5 px-4 font-semibold">Type</th>
                    <th className="py-3.5 px-4 font-semibold">Reference</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Points Movement</th>
                    <th className="py-3.5 px-4 font-semibold">Details & Reason</th>
                    <th className="py-3.5 px-4 font-semibold">Recorded Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                  {txLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">Loading campus points ledger from MySQL...</td>
                    </tr>
                  ) : transactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">No ledger transactions found.</td>
                    </tr>
                  ) : (
                    transactions.map(t => (
                      <tr key={t.transaction_id} className="hover:bg-emerald-500/5 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-400">
                          TX#{t.transaction_id}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#172B22] dark:text-white block">{t.student_name}</span>
                          <span className="text-[11px] text-gray-400 font-mono">{t.student_id}</span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300">
                          {t.department || 'General'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                            {t.transaction_type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-teal-600 dark:text-teal-400">
                          {t.reference_id || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <span className={`inline-flex items-center gap-0.5 font-black text-xs px-2 py-0.5 rounded-md ${
                            t.points_delta > 0
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}>
                            {t.points_delta > 0 ? `+${t.points_delta}` : t.points_delta} pts
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300 max-w-xs truncate">
                          <span>{t.reason || t.calculation_details}</span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-400 text-[11px]">
                          {new Date(t.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {txPagination.pages > 1 && (
              <div className={`p-4 border-t flex items-center justify-between text-xs ${
                isDarkMode ? 'border-[#1E4336] text-gray-400' : 'border-[#DCEBDD] text-gray-600'
              }`}>
                <span>Total {txPagination.total} ledger movements recorded</span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={txPagination.page <= 1}
                    onClick={() => loadTransactions(txPagination.page - 1)}
                    className="px-3 py-1.5 rounded-lg border disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="font-bold">{txPagination.page} / {txPagination.pages}</span>
                  <button
                    disabled={txPagination.page >= txPagination.pages}
                    onClick={() => loadTransactions(txPagination.page + 1)}
                    className="px-3 py-1.5 rounded-lg border disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: MANUAL ADJUSTMENTS                                                 */}
      {/* ========================================================================= */}
      {activeSubTab === 'adjustments' && (
        <div className="max-w-2xl mx-auto w-full">
          <div className={`p-6 sm:p-8 rounded-3xl border shadow-sm ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200 dark:border-gray-800">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <Edit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-['Outfit']">Manual Points Adjustment</h3>
                <p className="text-xs text-gray-500">Award extra points for campus events or reverse erroneous point transactions.</p>
              </div>
            </div>

            {adjSuccessMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{adjSuccessMsg}</span>
              </div>
            )}

            {adjErrorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{adjErrorMsg}</span>
              </div>
            )}

            <form onSubmit={handleManualAdjustmentSubmit} className="flex flex-col gap-4 text-xs">
              {/* Select Student */}
              <div>
                <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  Select Student Account *
                </label>
                <select
                  value={selectedStudentForAdj}
                  onChange={(e) => setSelectedStudentForAdj(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                  }`}
                  required
                >
                  <option value="">-- Choose student from directory --</option>
                  {studentsList.map(s => (
                    <option key={s.user_id} value={s.user_id}>
                      {s.full_name} ({s.student_id || `ID#${s.user_id}`}) – {s.department || 'Campus'} &bull; Balance: {s.eco_points || 0} pts
                    </option>
                  ))}
                </select>
              </div>

              {selectedStudentObj && (
                <div className={`p-3 rounded-xl border flex items-center justify-between ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-gray-200'
                }`}>
                  <span className="text-gray-500">Current Points Balance:</span>
                  <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                    {selectedStudentObj.eco_points || 0} pts
                  </span>
                </div>
              )}

              {/* Adjustment Type: Add or Deduct */}
              <div>
                <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  Adjustment Operation
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAdjType('add')}
                    className={`py-2.5 px-4 rounded-xl border font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      adjType === 'add'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-transparent text-gray-600 dark:text-gray-300 border-gray-300 dark:border-[#1E4336]'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Award Points (+)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjType('deduct')}
                    className={`py-2.5 px-4 rounded-xl border font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      adjType === 'deduct'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-transparent text-gray-600 dark:text-gray-300 border-gray-300 dark:border-[#1E4336]'
                    }`}
                  >
                    <Minus className="w-4 h-4" />
                    <span>Deduct Points (-)</span>
                  </button>
                </div>
              </div>

              {/* Points Amount */}
              <div>
                <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  Number of Eco Points *
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={adjPoints}
                  onChange={(e) => setAdjPoints(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                  }`}
                  required
                />
              </div>

              {/* Mandatory Reason */}
              <div>
                <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                  Institutional Reason / Event Justification *
                </label>
                <textarea
                  rows={3}
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="e.g. Special recognition for leading the Campus Biodiversity audit..."
                  className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                  }`}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={adjSubmitting}
                className="mt-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
              >
                {adjSubmitting ? 'Recording Transaction in Ledger...' : 'Record Points Adjustment in Ledger'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: CAMPAIGN BONUSES                                                   */}
      {/* ========================================================================= */}
      {activeSubTab === 'campaigns' && (
        <div className="flex flex-col gap-6">
          <div className={`p-6 rounded-3xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
            <h3 className="font-bold font-['Outfit'] text-sm mb-4">Configured Campaign Reward Rules</h3>

            {campRewardsLoading ? (
              <div className="py-8 text-center text-xs text-gray-400">Loading campaign rules...</div>
            ) : campaignRewardRules.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-400">No custom campaign bonus rules configured yet.</div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                {campaignRewardRules.map(r => (
                  <div key={r.reward_rule_id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-gray-800 dark:text-white block">{r.campaign_title || r.campaign_id}</span>
                      <span className="text-[11px] text-gray-400">Condition: <strong>{r.reward_condition.replace('_', ' ')}</strong></span>
                    </div>
                    <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                      +{r.points} pts bonus
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: LEADERBOARD MANAGEMENT                                             */}
      {/* ========================================================================= */}
      {activeSubTab === 'leaderboard' && (
        <div className="flex flex-col gap-6">
          {/* Filters */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-500">Ranking Period:</span>
              {['all', 'monthly', 'yearly'].map(p => (
                <button
                  key={p}
                  onClick={() => setLbPeriod(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-colors cursor-pointer ${
                    lbPeriod === p
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {p === 'all' ? 'All Time' : p}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className={`rounded-3xl border overflow-hidden shadow-xs ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className={`border-b ${isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'}`}>
                  <tr>
                    <th className="py-3.5 px-4 font-semibold text-center">Rank</th>
                    <th className="py-3.5 px-4 font-semibold">Student ID</th>
                    <th className="py-3.5 px-4 font-semibold">Full Name</th>
                    <th className="py-3.5 px-4 font-semibold">Department</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Approved Activities</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Points Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                  {lbLoading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400">Calculating rankings from points ledger...</td>
                    </tr>
                  ) : leaderboardRows.map((r, i) => (
                    <tr key={r.user_id} className="hover:bg-emerald-500/5">
                      <td className="py-3.5 px-4 text-center font-bold">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                          i === 0 ? 'bg-amber-400 text-amber-950 font-black' :
                          i === 1 ? 'bg-gray-300 text-gray-800 font-bold' :
                          i === 2 ? 'bg-amber-700/30 text-amber-900 font-bold' :
                          'text-gray-500'
                        }`}>
                          {i + 1}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-400">{r.student_id}</td>
                      <td className="py-3.5 px-4 font-semibold text-gray-900 dark:text-white">{r.full_name}</td>
                      <td className="py-3.5 px-4 text-gray-500">{r.department}</td>
                      <td className="py-3.5 px-4 text-center font-bold text-teal-600">{r.approved_activities}</td>
                      <td className="py-3.5 px-4 text-right font-black text-emerald-600 dark:text-emerald-400 text-sm">
                        {r.total_points} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: REWARD TIERS & ACHIEVEMENTS                                        */}
      {/* ========================================================================= */}
      {activeSubTab === 'achievements' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { name: 'Eco Starter', threshold: '0 – 100 pts', color: 'from-emerald-400 to-teal-500', icon: Sparkles, desc: 'Introductory level for newly registered campus members participating in waste segregation.' },
            { name: 'Eco Explorer', threshold: '101 – 300 pts', color: 'from-teal-500 to-cyan-600', icon: Award, desc: 'Active participants with regular verified cycle commutes and recycling contributions.' },
            { name: 'Eco Champion', threshold: '301 – 600 pts', color: 'from-blue-500 to-indigo-600', icon: Flame, desc: 'Consistent green contributors who maintain trees and volunteer in campus campaigns.' },
            { name: 'Eco Legend', threshold: '600+ pts', color: 'from-purple-500 to-amber-500', icon: Zap, desc: 'Elite campus sustainability leaders awarded institutional sustainability honors.' },
          ].map(tier => (
            <div key={tier.name} className={`p-6 rounded-3xl border flex flex-col justify-between ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
            }`}>
              <div>
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${tier.color} text-white flex items-center justify-center mb-4 shadow-md`}>
                  <tier.icon className="w-6 h-6" />
                </div>
                <h4 className="font-extrabold text-base font-['Outfit']">{tier.name}</h4>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs block mt-0.5">{tier.threshold}</span>
                <p className="text-xs text-gray-500 mt-2">{tier.desc}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT ACTIVITY POINT RULE MODAL                                            */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {editingRule && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-lg p-6 sm:p-7 rounded-3xl border shadow-2xl overflow-y-auto max-h-[90vh] ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-800 mb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    {editingRule.category_name}
                  </span>
                  <h3 className="text-lg font-bold font-['Outfit']">{editingRule.activity_name}</h3>
                </div>
                <button
                  onClick={() => setEditingRule(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#071B15] text-gray-500 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {ruleModalSuccess && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{ruleModalSuccess}</span>
                </div>
              )}

              {ruleModalError && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{ruleModalError}</span>
                </div>
              )}

              <form onSubmit={handleSaveRule} className="flex flex-col gap-4 text-xs">
                {/* Reward Method Toggle: Fixed vs Quantity-Based */}
                <div>
                  <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Reward Calculation Method *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setEditMethod('fixed')}
                      className={`p-3 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                        editMethod === 'fixed'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-transparent text-gray-700 dark:text-gray-300 border-gray-300 dark:border-[#1E4336]'
                      }`}
                    >
                      <span className="block font-bold">Method A: Fixed Points</span>
                      <span className="text-[10px] opacity-80 block mt-0.5">Flat points per approved activity</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditMethod('quantity_based')}
                      className={`p-3 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                        editMethod === 'quantity_based'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-transparent text-gray-700 dark:text-gray-300 border-gray-300 dark:border-[#1E4336]'
                      }`}
                    >
                      <span className="block font-bold">Method B: Quantity-Based</span>
                      <span className="text-[10px] opacity-80 block mt-0.5">Points proportional to quantity (kg, km, etc.)</span>
                    </button>
                  </div>
                </div>

                {/* Points Inputs based on method */}
                {editMethod === 'fixed' ? (
                  <div>
                    <label className="block font-semibold mb-1">Fixed Eco Points Awarded *</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={editFixedPoints}
                      onChange={(e) => setEditFixedPoints(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                      }`}
                      required
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Points per Unit *</label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={editPointsPerUnit}
                        onChange={(e) => setEditPointsPerUnit(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                          isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                        }`}
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Unit Label</label>
                      <input
                        type="text"
                        value={editUnit}
                        onChange={(e) => setEditUnit(e.target.value)}
                        placeholder="e.g. kg, km, litres"
                        className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                          isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                        }`}
                      />
                    </div>
                  </div>
                )}

                {/* Maximum Cap & Minimum Quantity */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Maximum Points Cap (per activity)</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={editMaxPoints}
                      onChange={(e) => setEditMaxPoints(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Minimum Eligible Quantity</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={editMinQty}
                      onChange={(e) => setEditMinQty(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>
                </div>

                {/* Enabled Toggle */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="ruleEnabled"
                    checked={editIsEnabled}
                    onChange={(e) => setEditIsEnabled(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                  />
                  <label htmlFor="ruleEnabled" className="font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
                    Enable this points rule for active campus verification
                  </label>
                </div>

                {/* Mandatory Change Reason */}
                <div>
                  <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Mandatory Reason for Configuration Change *
                  </label>
                  <textarea
                    rows={2}
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="e.g. Increased reward incentive based on Faculty Green Committee resolution..."
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                    }`}
                    required
                  />
                </div>

                <div className="mt-4 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingRule(null)}
                    className="px-4 py-2 rounded-xl border text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={ruleSaving}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs cursor-pointer shadow-xs"
                  >
                    {ruleSaving ? 'Saving Rule...' : 'Save Rule to MySQL'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* RULE VERSION HISTORY DRAWER                                               */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {historyRule && (
          <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-2xs flex justify-end">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className={`w-full max-w-lg h-full shadow-2xl flex flex-col p-6 overflow-y-auto ${
                isDarkMode ? 'bg-[#0B231B] text-white' : 'bg-white text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-800 mb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Points Rule History</span>
                  <h3 className="text-base font-bold font-['Outfit']">{historyRule.activity_name}</h3>
                </div>
                <button
                  onClick={() => setHistoryRule(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#071B15] text-gray-500 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {ruleHistoryLoading ? (
                <div className="py-12 text-center text-xs text-gray-400">Loading version history...</div>
              ) : ruleHistoryList.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  This rule is currently on its initial version (v1). No administrative configuration changes recorded yet.
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {ruleHistoryList.map(h => {
                    const prev = typeof h.previous_configuration === 'string' ? JSON.parse(h.previous_configuration) : h.previous_configuration;
                    const next = typeof h.new_configuration === 'string' ? JSON.parse(h.new_configuration) : h.new_configuration;

                    return (
                      <div key={h.history_id} className={`p-4 rounded-2xl border text-xs ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#DCEBDD]'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">v{h.version} Change</span>
                          <span className="text-[10px] text-gray-400">{new Date(h.changed_at).toLocaleString()}</span>
                        </div>

                        <p className="font-semibold text-gray-800 dark:text-gray-200 mb-2">{h.change_reason}</p>

                        <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-black/5 dark:bg-white/5 font-mono text-[11px]">
                          <div>
                            <span className="text-gray-400 block text-[10px]">Previous:</span>
                            <span>{prev.reward_method === 'quantity_based' ? `${prev.points_per_unit} pts/unit` : `${prev.fixed_points} pts fixed`}</span>
                          </div>
                          <div>
                            <span className="text-emerald-600 dark:text-emerald-400 block text-[10px]">Updated To:</span>
                            <span className="font-bold">{next.reward_method === 'quantity_based' ? `${next.points_per_unit} pts/unit` : `${next.fixed_points} pts fixed`}</span>
                          </div>
                        </div>

                        <span className="text-[10px] text-gray-400 block mt-2">Authorized by: {h.changed_by_name || 'System Admin'}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
