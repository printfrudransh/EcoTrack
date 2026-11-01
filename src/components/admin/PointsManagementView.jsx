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
  ChevronRight,
  ChevronDown,
  Trophy,
  Medal,
  Crown,
  Calculator,
  Sliders,
  CheckSquare,
  RefreshCw,
  Building2,
  Flag,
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
  fetchLeaderboardStudentsApi,
  fetchLeaderboardDepartmentsApi,
  fetchLeaderboardCampaignsApi,
  fetchCampaignRewardRulesApi,
  saveCampaignRewardRuleApi,
  validatePointsFormulaApi,
} from '../../services/adminPoints';
import { fetchAdminUsersApi } from '../../services/adminUsers';

export default function PointsManagementView({ isDarkMode = false }) {
  // Navigation Submenu: 7 Tabs matching requirement Section 4
  // 1. Points Overview, 2. Activity Points Rules, 3. Leaderboard, 4. Points Transactions, 5. Manual Adjustments, 6. Campaign Bonuses, 7. Achievements & Rewards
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
  const [editMethod, setEditMethod] = useState('fixed'); // 'fixed' | 'points_per_unit' | 'tier_based' | 'base_plus_quantity' | 'custom_formula'
  const [editFixedPoints, setEditFixedPoints] = useState(20);
  const [editPointsPerUnit, setEditPointsPerUnit] = useState(2.0);
  const [editBasePoints, setEditBasePoints] = useState(10);
  const [editFormulaExpression, setEditFormulaExpression] = useState('');
  const [editTiers, setEditTiers] = useState([
    { min: 0, max: 2, points: 10 },
    { min: 2, max: 5, points: 20 },
    { min: 5, max: 10, points: 35 },
    { min: 10, max: null, points: 50 },
  ]);
  const [editUnit, setEditUnit] = useState('');
  const [editMaxPoints, setEditMaxPoints] = useState(100);
  const [editMinQty, setEditMinQty] = useState(0);
  const [editDailyLimit, setEditDailyLimit] = useState('');
  const [editWeeklyLimit, setEditWeeklyLimit] = useState('');
  const [editMonthlyLimit, setEditMonthlyLimit] = useState('');
  const [editIsEnabled, setEditIsEnabled] = useState(true);
  const [editReason, setEditReason] = useState('');
  const [ruleSaving, setRuleSaving] = useState(false);
  const [ruleModalError, setRuleModalError] = useState('');
  const [ruleModalSuccess, setRuleModalSuccess] = useState('');

  // Live Formula Test & Preview
  const [formulaTestQty, setFormulaTestQty] = useState(5);
  const [formulaValidationResult, setFormulaValidationResult] = useState(null);
  const [validatingFormula, setValidatingFormula] = useState(false);

  // Two-Step Confirmation Modal State
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [pendingRulePayload, setPendingRulePayload] = useState(null);
  const [isMajorChange, setIsMajorChange] = useState(false);

  // Rule Version History Drawer State
  const [historyRule, setHistoryRule] = useState(null);
  const [ruleHistoryList, setRuleHistoryList] = useState([]);
  const [ruleHistoryLoading, setRuleHistoryLoading] = useState(false);

  // Leaderboard Management State
  const [lbSubTab, setLbSubTab] = useState('students'); // 'students' | 'departments' | 'campaigns'
  const [lbPeriod, setLbPeriod] = useState('all'); // 'all' | 'monthly' | 'yearly' | 'custom'
  const [lbStartDate, setLbStartDate] = useState('');
  const [lbEndDate, setLbEndDate] = useState('');
  const [lbDept, setLbDept] = useState('All');
  const [lbCategory, setLbCategory] = useState('All');
  const [lbLoading, setLbLoading] = useState(false);
  const [lbKpiStats, setLbKpiStats] = useState({
    totalRankedStudents: 0,
    highestStudentPoints: 0,
    totalDepartmentContributors: 0,
    pointsAwardedThisMonth: 0,
  });
  const [lbStudents, setLbStudents] = useState([]);
  const [lbDepartments, setLbDepartments] = useState([]);
  const [lbCampaigns, setLbCampaigns] = useState([]);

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
  const [newCampId, setNewCampId] = useState(1);
  const [newCampPoints, setNewCampPoints] = useState(50);
  const [newCampCondition, setNewCampCondition] = useState('verified_participation');
  const [campSaving, setCampSaving] = useState(false);

  const campusDepartments = [
    'Computer Science & Engineering',
    'Electronics & Communication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Biotechnology',
    'Information Science',
    'Environmental Studies',
  ];

  const standardCategories = [
    'Waste & Recycling',
    'Tree Planting & Biodiversity',
    'Sustainable Transport',
    'Energy & Water Conservation',
    'Community & Awareness',
  ];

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

  // Load Leaderboard Data
  const loadLeaderboardData = async () => {
    setLbLoading(true);
    try {
      if (lbSubTab === 'students') {
        const res = await fetchLeaderboardStudentsApi({
          period: lbPeriod,
          startDate: lbPeriod === 'custom' ? lbStartDate : undefined,
          endDate: lbPeriod === 'custom' ? lbEndDate : undefined,
          department: lbDept,
          category: lbCategory,
        });
        if (res.success) {
          setLbStudents(res.rankings || []);
          if (res.stats) setLbKpiStats(res.stats);
        }
      } else if (lbSubTab === 'departments') {
        const res = await fetchLeaderboardDepartmentsApi({ period: lbPeriod });
        if (res.success) {
          setLbDepartments(res.departments || []);
        }
      } else if (lbSubTab === 'campaigns') {
        const res = await fetchLeaderboardCampaignsApi();
        if (res.success) {
          setLbCampaigns(res.campaigns || []);
        }
      }
    } catch (err) {
      console.error('Failed to load leaderboard data:', err);
    } finally {
      setLbLoading(false);
    }
  };

  // Load Transactions Ledger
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
    else if (activeSubTab === 'leaderboard') loadLeaderboardData();
    else if (activeSubTab === 'transactions') loadTransactions(1);
    else if (activeSubTab === 'campaigns') loadCampaignRewardRules();
  }, [activeSubTab]);

  useEffect(() => {
    if (activeSubTab === 'leaderboard') {
      loadLeaderboardData();
    }
  }, [lbSubTab, lbPeriod, lbStartDate, lbEndDate, lbDept, lbCategory]);

  useEffect(() => {
    if (activeSubTab === 'transactions') {
      const timer = setTimeout(() => loadTransactions(1), 200);
      return () => clearTimeout(timer);
    }
  }, [txSearch, txTypeFilter, txSignFilter, txDateRange]);

  // Open Edit Rule Modal
  const handleOpenEditRule = (rule) => {
    setEditingRule(rule);
    const method = rule.reward_method || 'fixed';
    setEditMethod(method);
    setEditFixedPoints(rule.fixed_points !== undefined ? rule.fixed_points : 20);
    setEditPointsPerUnit(rule.points_per_unit !== undefined ? parseFloat(rule.points_per_unit) : 2.0);
    setEditBasePoints(rule.base_points !== undefined ? rule.base_points : 10);
    setEditFormulaExpression(rule.formula_expression || `MIN(${rule.base_points || 10} + (verified_quantity * ${rule.points_per_unit || 5}), ${rule.maximum_points || 50})`);

    // Parse tiers if available
    let parsedTiers = [
      { min: 0, max: 2, points: 10 },
      { min: 2, max: 5, points: 20 },
      { min: 5, max: 10, points: 35 },
      { min: 10, max: null, points: 50 },
    ];
    if (rule.tier_ranges_json) {
      try {
        const t = typeof rule.tier_ranges_json === 'string' ? JSON.parse(rule.tier_ranges_json) : rule.tier_ranges_json;
        if (Array.isArray(t) && t.length > 0) {
          parsedTiers = t.map(item => ({
            min: item.min !== undefined ? item.min : (item.minimum_quantity || 0),
            max: item.max !== undefined ? item.max : (item.maximum_quantity !== undefined ? item.maximum_quantity : null),
            points: item.points !== undefined ? item.points : (item.reward_points || 0),
          }));
        }
      } catch (e) {
        console.warn('Could not parse tier_ranges_json:', e);
      }
    }
    setEditTiers(parsedTiers);

    setEditUnit(rule.unit || 'units');
    setEditMaxPoints(rule.maximum_points || 100);
    setEditMinQty(parseFloat(rule.minimum_quantity || 0));
    setEditDailyLimit(rule.daily_limit || '');
    setEditWeeklyLimit(rule.weekly_limit || '');
    setEditMonthlyLimit(rule.monthly_limit || '');
    setEditIsEnabled(rule.is_enabled === 1 || rule.is_enabled === true);
    setEditReason('');
    setRuleModalError('');
    setRuleModalSuccess('');
    setFormulaTestQty(5);
    setFormulaValidationResult(null);
  };

  // Safe client-side calculation preview for test quantity
  const calculateTestReward = (method, qty, testConfig) => {
    const q = parseFloat(qty) || 0;
    const maxP = parseInt(testConfig.maxPoints || 100, 10);

    if (method === 'fixed') {
      return {
        points: parseInt(testConfig.fixedPoints || 20, 10),
        formula: `${testConfig.fixedPoints || 20} pts (fixed)`,
        isCapped: false,
      };
    } else if (method === 'points_per_unit' || method === 'quantity_based') {
      const raw = Math.round(q * parseFloat(testConfig.pointsPerUnit || 0));
      const capped = Math.min(maxP, raw);
      return {
        points: capped,
        formula: `${q} × ${testConfig.pointsPerUnit} pts = ${raw} pts`,
        isCapped: raw > maxP,
      };
    } else if (method === 'base_plus_quantity') {
      const base = parseInt(testConfig.basePoints || 0, 10);
      const ppu = parseFloat(testConfig.pointsPerUnit || 0);
      const raw = Math.round(base + (q * ppu));
      const capped = Math.min(maxP, raw);
      return {
        points: capped,
        formula: `${base} base + (${q} × ${ppu}) = ${raw} pts`,
        isCapped: raw > maxP,
      };
    } else if (method === 'tier_based') {
      const tiers = testConfig.tiers || [];
      let foundPts = 0;
      let matchedDesc = 'No tier matched';
      for (const t of tiers) {
        const minQ = parseFloat(t.min || 0);
        const maxQ = t.max !== null && t.max !== undefined && t.max !== '' ? parseFloat(t.max) : Infinity;
        if (q >= minQ && q < maxQ) {
          foundPts = parseInt(t.points || 0, 10);
          matchedDesc = `Tier [${minQ} – ${maxQ === Infinity ? '∞' : maxQ}]: ${foundPts} pts`;
          break;
        }
      }
      return {
        points: foundPts,
        formula: matchedDesc,
        isCapped: false,
      };
    } else if (method === 'custom_formula') {
      return {
        points: formulaValidationResult?.calculatedPoints !== undefined ? formulaValidationResult.calculatedPoints : '—',
        formula: testConfig.formulaExpression || '—',
        isCapped: formulaValidationResult?.isCapped || false,
      };
    }
    return { points: 0, formula: 'N/A', isCapped: false };
  };

  // Validate custom formula on server
  const handleValidateFormula = async () => {
    if (!editFormulaExpression.trim()) {
      setRuleModalError('Please enter a formula expression.');
      return;
    }
    setValidatingFormula(true);
    setRuleModalError('');
    try {
      const res = await validatePointsFormulaApi({
        formula: editFormulaExpression.trim(),
        sampleQuantity: formulaTestQty,
        basePoints: editBasePoints,
        pointsPerUnit: editPointsPerUnit,
        maximumPoints: editMaxPoints,
      });

      if (res.valid) {
        setFormulaValidationResult(res);
      } else {
        setFormulaValidationResult(null);
        setRuleModalError(res.error || 'Invalid formula expression syntax.');
      }
    } catch (err) {
      setRuleModalError('Could not contact formula verification service.');
    } finally {
      setValidatingFormula(false);
    }
  };

  // Step 1: Intercept Save Rule Click and Display Mandatory Confirmation Modal
  const handleInitiateSaveRule = (e) => {
    e.preventDefault();
    if (!editingRule) return;

    if (!editReason.trim()) {
      setRuleModalError('A mandatory institutional reason is required to modify this points rule.');
      return;
    }

    if (editMethod === 'custom_formula' && !editFormulaExpression.trim()) {
      setRuleModalError('Please provide a valid mathematical formula expression.');
      return;
    }

    // Detect if this is a major change (>50% point increase or method change from fixed to formula)
    const oldMethod = editingRule.reward_method || 'fixed';
    const oldPoints = editingRule.fixed_points || 20;
    const newPoints = editMethod === 'fixed' ? parseInt(editFixedPoints, 10) : parseInt(editMaxPoints, 10);
    const isMajor = (oldMethod !== editMethod) || (newPoints >= oldPoints * 1.5) || (newPoints <= oldPoints * 0.5);
    setIsMajorChange(isMajor);

    const payload = {
      rewardMethod: editMethod,
      fixedPoints: parseInt(editFixedPoints, 10),
      pointsPerUnit: parseFloat(editPointsPerUnit),
      basePoints: parseInt(editBasePoints, 10),
      formulaExpression: editFormulaExpression.trim(),
      tierRangesJson: editTiers,
      unit: editUnit || 'units',
      maximumPoints: parseInt(editMaxPoints, 10),
      minimumQuantity: parseFloat(editMinQty || 0),
      dailyLimit: editDailyLimit ? parseInt(editDailyLimit, 10) : null,
      weeklyLimit: editWeeklyLimit ? parseInt(editWeeklyLimit, 10) : null,
      monthlyLimit: editMonthlyLimit ? parseInt(editMonthlyLimit, 10) : null,
      isEnabled: editIsEnabled,
      changeReason: editReason.trim(),
    };

    setPendingRulePayload(payload);
    setConfirmModalOpen(true);
  };

  // Step 2: Confirm and Save to MySQL
  const handleConfirmSaveRule = async () => {
    if (!editingRule || !pendingRulePayload) return;

    setRuleSaving(true);
    setRuleModalError('');

    try {
      const res = await updateActivityPointRuleApi(editingRule.rule_id, pendingRulePayload);
      if (res.success) {
        setConfirmModalOpen(false);
        setRuleModalSuccess(res.message);
        setTimeout(async () => {
          setEditingRule(null);
          setPendingRulePayload(null);
          await loadRules();
        }, 1200);
      } else {
        setConfirmModalOpen(false);
        setRuleModalError(res.error || 'Failed to update points rule.');
      }
    } catch (err) {
      setConfirmModalOpen(false);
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

  // Current calculation preview for editor modal
  const livePreview = useMemo(() => {
    return calculateTestReward(editMethod, formulaTestQty, {
      fixedPoints: editFixedPoints,
      pointsPerUnit: editPointsPerUnit,
      basePoints: editBasePoints,
      maxPoints: editMaxPoints,
      tiers: editTiers,
      formulaExpression: editFormulaExpression,
    });
  }, [editMethod, formulaTestQty, editFixedPoints, editPointsPerUnit, editBasePoints, editMaxPoints, editTiers, editFormulaExpression, formulaValidationResult]);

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
            Configure sustainability rewards, monitor student contributions and manage campus-wide Eco Points.
          </p>
        </div>

        {/* Botanical Illustration Header */}
        <div className="w-full md:w-auto self-end md:self-center shrink-0">
          <CampusBannerIllustration />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SUBMENU TAB NAVIGATION (7 FUNCTIONAL TABS)                             */}
      {/* ========================================================================= */}
      <div className={`p-1.5 rounded-2xl border flex flex-wrap gap-1 shadow-2xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        {[
          { id: 'overview', label: '1. Points Overview', icon: BarChart3 },
          { id: 'rules', label: '2. Activity Points Rules', icon: Zap, highlight: true },
          { id: 'leaderboard', label: '3. Leaderboard', icon: Trophy, highlight: true },
          { id: 'transactions', label: '4. Points Transactions', icon: History },
          { id: 'adjustments', label: '5. Manual Adjustments', icon: Edit },
          { id: 'campaigns', label: '6. Campaign Bonuses', icon: Megaphone },
          { id: 'achievements', label: '7. Achievements & Rewards', icon: Sparkles },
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
                <span className="text-[11px] font-semibold text-gray-400">Students With Pts</span>
                <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black font-['Outfit'] text-blue-600 dark:text-blue-400">
                {overviewStats ? overviewStats.studentsWithPoints : '0'}
              </div>
            </div>

            {/* 4. Average Points Per Student */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">Avg Pts / Student</span>
                <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black font-['Outfit'] text-purple-600 dark:text-purple-400">
                {overviewStats ? `${overviewStats.averagePointsPerStudent} pts` : '0 pts'}
              </div>
            </div>

            {/* 5. Campaign Bonus Points */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">Campaign Bonuses</span>
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black font-['Outfit'] text-amber-600 dark:text-amber-400">
                {overviewStats ? `${overviewStats.campaignBonusPoints.toLocaleString()} pts` : '0 pts'}
              </div>
            </div>

            {/* 6. Points Reversed */}
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-400">Points Reversed</span>
                <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-black font-['Outfit'] text-rose-600 dark:text-rose-400">
                {overviewStats ? `${overviewStats.reversedPoints.toLocaleString()} pts` : '0 pts'}
              </div>
            </div>
          </div>

          {/* Visualizations Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Points Over Time Bar Chart */}
            <div className={`p-6 rounded-3xl border shadow-xs flex flex-col justify-between ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-sm font-['Outfit']">Points Awarded Over Time</h3>
                  <span className="text-[11px] text-gray-400">Monthly breakdown for {new Date().getFullYear()}</span>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  Current Year
                </span>
              </div>

              {overviewLoading ? (
                <div className="h-48 flex items-center justify-center text-xs text-gray-400">Loading chart...</div>
              ) : (
                <div className="h-52 flex items-end justify-between gap-1 pt-6 px-2">
                  {(overviewCharts?.monthlySeries || []).map((m, idx) => {
                    const maxVal = Math.max(...(overviewCharts?.monthlySeries || []).map(x => x.earned), 100);
                    const hPct = Math.min(100, Math.max(8, Math.round((m.earned / maxVal) * 100)));
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 group relative">
                        <div
                          style={{ height: `${hPct}%` }}
                          className="w-full max-w-[28px] rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:from-emerald-500 group-hover:to-teal-300 transition-all cursor-pointer shadow-2xs"
                        />
                        <span className="text-[10px] font-semibold text-gray-400">{m.month}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Points by Category Doughnut */}
            <div className={`p-6 rounded-3xl border shadow-xs flex flex-col justify-between ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-bold text-sm font-['Outfit']">Points by Activity Category</h3>
                  <span className="text-[11px] text-gray-400">Verified participation distribution</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
                <div className="space-y-2 flex-1 w-full text-xs">
                  {(overviewCharts?.categoryDistribution || []).map((cat, idx) => {
                    const totalCatPts = (overviewCharts?.categoryDistribution || []).reduce((s, c) => s + c.points, 0) || 1;
                    const pct = Math.round((cat.points / totalCatPts) * 100);
                    return (
                      <div key={idx} className="flex items-center justify-between py-1 border-b border-gray-100 dark:border-[#1E4336]">
                        <div className="flex items-center gap-2 truncate">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                          <span className="font-semibold text-gray-700 dark:text-gray-300 truncate">{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold">{cat.points} pts</span>
                          <span className="text-gray-400 text-[11px] w-8 text-right">{pct}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ACTIVITY POINTS RULES (ADMINISTRATOR-CONTROLLED CONFIGURATION)      */}
      {/* ========================================================================= */}
      {activeSubTab === 'rules' && (
        <div className="flex flex-col gap-6">
          {/* Rules Toolbar */}
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shadow-2xs ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search activity point rules..."
                value={ruleSearch}
                onChange={(e) => setRuleSearch(e.target.value)}
                className={`w-full pl-9 pr-4 py-2 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500 ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white placeholder-gray-500' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-900 placeholder-gray-400'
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
                <option value="All">All Categories</option>
                {standardCategories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <button
                onClick={loadRules}
                className="p-2 rounded-xl border hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                title="Refresh Rules"
              >
                <RotateCcw className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          </div>

          {/* Configurable Activity Points Rules Table */}
          <div className={`rounded-3xl border overflow-hidden shadow-xs ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className={`border-b ${
                  isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'
                }`}>
                  <tr>
                    <th className="py-3.5 px-4 font-semibold">Category</th>
                    <th className="py-3.5 px-4 font-semibold">Activity Name</th>
                    <th className="py-3.5 px-4 font-semibold">Reward Method</th>
                    <th className="py-3.5 px-4 font-semibold">Current Points Rule / Formula</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Max Points Cap</th>
                    <th className="py-3.5 px-4 font-semibold text-center">Status</th>
                    <th className="py-3.5 px-4 font-semibold">Version / Updated</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                  {rulesLoading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                          <span>Loading activity reward rules from MySQL...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredRules.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-400">
                        No activity points rules found.
                      </td>
                    </tr>
                  ) : (
                    filteredRules.map(r => {
                      const isEnabled = r.is_enabled === 1 || r.is_enabled === true;
                      let formulaDisplay = '';
                      if (r.reward_method === 'fixed') {
                        formulaDisplay = `${r.fixed_points} pts fixed reward`;
                      } else if (r.reward_method === 'points_per_unit' || r.reward_method === 'quantity_based') {
                        formulaDisplay = `${r.points_per_unit} pts per ${r.unit || 'unit'}`;
                      } else if (r.reward_method === 'base_plus_quantity') {
                        formulaDisplay = `${r.base_points || 0} base + (${r.points_per_unit} pts / ${r.unit || 'unit'})`;
                      } else if (r.reward_method === 'tier_based') {
                        formulaDisplay = `Tier-based quantity ranges`;
                      } else if (r.reward_method === 'custom_formula') {
                        formulaDisplay = r.formula_expression || 'Custom formula builder';
                      }

                      return (
                        <tr key={r.rule_id} className="hover:bg-emerald-500/5 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-gray-600 dark:text-gray-300 text-[11px]">
                              {r.category_name}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-[#172B22] dark:text-white block text-xs">
                              {r.activity_name}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              {r.reward_method.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px] text-gray-700 dark:text-gray-300">
                            <span className="bg-gray-100 dark:bg-gray-800/80 px-2 py-1 rounded-md">
                              {formulaDisplay}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold">
                            {r.maximum_points ? `${r.maximum_points} pts` : 'No Cap'}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isEnabled
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                            }`}>
                              {isEnabled ? 'Enabled' : 'Disabled'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-gray-500 text-[11px]">
                            <span className="font-mono font-bold text-emerald-600">v{r.current_version || 1}</span>
                            <span className="block text-[10px] text-gray-400">
                              {new Date(r.updated_at).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenRuleHistory(r)}
                                className="p-1.5 rounded-lg border hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 cursor-pointer"
                                title="View Version History"
                              >
                                <History className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenEditRule(r)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
                              >
                                <Edit className="w-3 h-3" />
                                <span>Edit Rule</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: LEADERBOARD MANAGEMENT (MODULE 3)                                  */}
      {/* ========================================================================= */}
      {activeSubTab === 'leaderboard' && (
        <div className="flex flex-col gap-6">
          {/* Header & Sub-Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold font-['Outfit'] text-[#172B22] dark:text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>Eco Points Leaderboard</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Recognize the students and departments making the greatest verified environmental contributions.
              </p>
            </div>

            {/* Sub-tab Switcher: Students vs Departments vs Campaigns */}
            <div className={`p-1 rounded-xl border flex items-center gap-1 ${
              isDarkMode ? 'bg-[#071B15] border-[#1E4336]' : 'bg-gray-100 border-gray-200'
            }`}>
              <button
                onClick={() => setLbSubTab('students')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lbSubTab === 'students'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white'
                }`}
              >
                Student Rankings
              </button>
              <button
                onClick={() => setLbSubTab('departments')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lbSubTab === 'departments'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white'
                }`}
              >
                Department Rankings
              </button>
              <button
                onClick={() => setLbSubTab('campaigns')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  lbSubTab === 'campaigns'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : 'text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white'
                }`}
              >
                Campaign Leaderboard
              </button>
            </div>
          </div>

          {/* 4 KPI Statistic Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <span className="text-[11px] font-semibold text-gray-400 block">Total Ranked Students</span>
              <div className="text-2xl font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400 mt-1">
                {lbKpiStats.totalRankedStudents}
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <span className="text-[11px] font-semibold text-gray-400 block">Highest Student Points</span>
              <div className="text-2xl font-black font-['Outfit'] text-amber-500 mt-1">
                {lbKpiStats.highestStudentPoints} pts
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <span className="text-[11px] font-semibold text-gray-400 block">Department Contributors</span>
              <div className="text-2xl font-black font-['Outfit'] text-blue-600 dark:text-blue-400 mt-1">
                {lbKpiStats.totalDepartmentContributors}
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'}`}>
              <span className="text-[11px] font-semibold text-gray-400 block">Points Awarded This Month</span>
              <div className="text-2xl font-black font-['Outfit'] text-teal-600 dark:text-teal-400 mt-1">
                +{lbKpiStats.pointsAwardedThisMonth}
              </div>
            </div>
          </div>

          {/* Leaderboard Filters Bar */}
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shadow-2xs ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-gray-500">Period:</span>
              {[
                { id: 'all', label: 'All Time' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'yearly', label: 'Yearly' },
                { id: 'custom', label: 'Custom Range' },
              ].map(p => (
                <button
                  key={p.id}
                  onClick={() => setLbPeriod(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    lbPeriod === p.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}

              {lbPeriod === 'custom' && (
                <div className="flex items-center gap-1.5 ml-2">
                  <input
                    type="date"
                    value={lbStartDate}
                    onChange={(e) => setLbStartDate(e.target.value)}
                    className="p-1.5 text-xs rounded-lg border border-gray-300 dark:border-[#1E4336] bg-transparent"
                  />
                  <span className="text-xs text-gray-400">to</span>
                  <input
                    type="date"
                    value={lbEndDate}
                    onChange={(e) => setLbEndDate(e.target.value)}
                    className="p-1.5 text-xs rounded-lg border border-gray-300 dark:border-[#1E4336] bg-transparent"
                  />
                </div>
              )}
            </div>

            {lbSubTab === 'students' && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={lbDept}
                  onChange={(e) => setLbDept(e.target.value)}
                  className={`px-3 py-1.5 text-xs rounded-xl border focus:outline-none cursor-pointer ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-300' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
                  }`}
                >
                  <option value="All">All Departments</option>
                  {campusDepartments.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>

                <select
                  value={lbCategory}
                  onChange={(e) => setLbCategory(e.target.value)}
                  className={`px-3 py-1.5 text-xs rounded-xl border focus:outline-none cursor-pointer ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-300' : 'bg-[#F8FAF7] border-[#DCEBDD] text-gray-700'
                  }`}
                >
                  <option value="All">All Categories</option>
                  {standardCategories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* SUBTAB 1: STUDENT LEADERBOARD TABLE */}
          {lbSubTab === 'students' && (
            <div className={`rounded-3xl border overflow-hidden shadow-xs ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
            }`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'
                  }`}>
                    <tr>
                      <th className="py-3.5 px-4 font-semibold text-center w-16">Rank</th>
                      <th className="py-3.5 px-4 font-semibold">Student</th>
                      <th className="py-3.5 px-4 font-semibold">Student ID</th>
                      <th className="py-3.5 px-4 font-semibold">Department</th>
                      <th className="py-3.5 px-4 font-semibold text-center">Approved Activities</th>
                      <th className="py-3.5 px-4 font-semibold text-center">Achievement Tier</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Eco Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                    {lbLoading ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-gray-400">
                          <div className="flex flex-col items-center gap-2">
                            <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                            <span>Calculating verified rankings from ledger...</span>
                          </div>
                        </td>
                      </tr>
                    ) : lbStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-gray-400">
                          No student rankings available yet.
                        </td>
                      </tr>
                    ) : (
                      lbStudents.map((s, idx) => {
                        const isTop1 = idx === 0;
                        const isTop2 = idx === 1;
                        const isTop3 = idx === 2;

                        return (
                          <tr
                            key={s.user_id}
                            className={`hover:bg-emerald-500/5 transition-colors ${
                              isTop1 ? 'bg-amber-500/5' : isTop2 ? 'bg-slate-400/5' : isTop3 ? 'bg-amber-700/5' : ''
                            }`}
                          >
                            {/* Rank Badge */}
                            <td className="py-3.5 px-4 text-center font-bold">
                              {isTop1 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 font-black shadow-sm">
                                  1
                                </span>
                              ) : isTop2 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900 font-black shadow-sm">
                                  2
                                </span>
                              ) : isTop3 ? (
                                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 text-amber-100 font-black shadow-sm">
                                  3
                                </span>
                              ) : (
                                <span className="text-gray-400 font-bold">{idx + 1}</span>
                              )}
                            </td>

                            {/* Student Avatar + Name */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold text-[11px] flex items-center justify-center">
                                  {s.full_name.slice(0, 2).toUpperCase()}
                                </div>
                                <span className="font-bold text-[#172B22] dark:text-white">
                                  {s.full_name}
                                </span>
                              </div>
                            </td>

                            {/* Student ID */}
                            <td className="py-3.5 px-4 font-mono font-bold text-gray-500">
                              {s.student_id}
                            </td>

                            {/* Department */}
                            <td className="py-3.5 px-4 text-gray-600 dark:text-gray-300">
                              {s.department}
                            </td>

                            {/* Approved Activities */}
                            <td className="py-3.5 px-4 text-center font-bold text-teal-600 dark:text-teal-400">
                              {s.approved_activities}
                            </td>

                            {/* Achievement Tier */}
                            <td className="py-3.5 px-4 text-center">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${s.tier?.badgeClass || 'bg-gray-100 text-gray-600'}`}>
                                <Sparkles className="w-2.5 h-2.5" />
                                <span>{s.tier?.name || 'Eco Starter'}</span>
                              </span>
                            </td>

                            {/* Eco Points */}
                            <td className="py-3.5 px-4 text-right">
                              <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                                {s.eco_points} pts
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBTAB 2: DEPARTMENT RANKINGS TABLE */}
          {lbSubTab === 'departments' && (
            <div className={`rounded-3xl border overflow-hidden shadow-xs ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
            }`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'
                  }`}>
                    <tr>
                      <th className="py-3.5 px-4 font-semibold text-center w-16">Rank</th>
                      <th className="py-3.5 px-4 font-semibold">Department</th>
                      <th className="py-3.5 px-4 font-semibold text-center">Participating Students</th>
                      <th className="py-3.5 px-4 font-semibold text-center">Approved Activities</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Total Eco Points</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Avg Pts / Student</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                    {lbDepartments.map((d, idx) => (
                      <tr key={idx} className="hover:bg-emerald-500/5 transition-colors">
                        <td className="py-3.5 px-4 text-center font-bold">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                            idx === 0 ? 'bg-amber-400 text-amber-950 font-black' :
                            idx === 1 ? 'bg-slate-300 text-slate-900 font-bold' :
                            idx === 2 ? 'bg-amber-700 text-amber-100 font-bold' :
                            'text-gray-400'
                          }`}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-emerald-600" />
                            <span>{d.department}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold">
                          {d.participating_students}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-teal-600">
                          {d.approved_activities}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-emerald-600 dark:text-emerald-400 text-sm">
                          {d.total_points.toLocaleString()} pts
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-gray-700 dark:text-gray-300">
                          {d.average_points_per_student} pts
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUBTAB 3: CAMPAIGN LEADERBOARD TABLE */}
          {lbSubTab === 'campaigns' && (
            <div className={`rounded-3xl border overflow-hidden shadow-xs ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
            }`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className={`border-b ${
                    isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#526359]'
                  }`}>
                    <tr>
                      <th className="py-3.5 px-4 font-semibold text-center w-16">Rank</th>
                      <th className="py-3.5 px-4 font-semibold">Campaign Title</th>
                      <th className="py-3.5 px-4 font-semibold">Category</th>
                      <th className="py-3.5 px-4 font-semibold text-center">Volunteers</th>
                      <th className="py-3.5 px-4 font-semibold text-center">Approved Activities</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Campaign Points</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Bonus Points</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Total Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
                    {lbCampaigns.map((c, idx) => (
                      <tr key={c.campaign_id} className="hover:bg-emerald-500/5 transition-colors">
                        <td className="py-3.5 px-4 text-center font-bold">
                          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${
                            idx === 0 ? 'bg-amber-400 text-amber-950 font-black' :
                            idx === 1 ? 'bg-slate-300 text-slate-900 font-bold' :
                            idx === 2 ? 'bg-amber-700 text-amber-100 font-bold' :
                            'text-gray-400'
                          }`}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <Megaphone className="w-4 h-4 text-purple-600" />
                            <span>{c.title}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-gray-500">
                          {c.category}
                        </td>
                        <td className="py-3.5 px-4 text-center font-semibold">
                          {c.participating_students}
                        </td>
                        <td className="py-3.5 px-4 text-center font-bold text-teal-600">
                          {c.approved_activities}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                          {c.campaign_points} pts
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-amber-500">
                          +{c.bonus_points} pts
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-emerald-600 dark:text-emerald-400 text-sm">
                          {c.total_points} pts
                        </td>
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
      {/* TAB 4: POINTS TRANSACTIONS (LEDGER)                                       */}
      {/* ========================================================================= */}
      {activeSubTab === 'transactions' && (
        <div className="flex flex-col gap-6">
          <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shadow-2xs ${
            isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
          }`}>
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search transactions by student, USN, reason..."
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
                      <td colSpan={8} className="py-12 text-center text-gray-400">
                        No points have been awarded yet.
                      </td>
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
      {/* TAB 5: MANUAL ADJUSTMENTS                                                 */}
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
      {/* TAB 6: CAMPAIGN BONUSES                                                   */}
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
                      <span className="font-bold text-gray-800 dark:text-white block">{r.campaign_title || `Campaign #${r.campaign_id}`}</span>
                      <span className="text-[11px] text-gray-400">Condition: <strong>{(r.reward_condition || '').replace(/_/g, ' ')}</strong></span>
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
      {/* TAB 7: REWARD TIERS & ACHIEVEMENTS                                        */}
      {/* ========================================================================= */}
      {activeSubTab === 'achievements' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { name: 'Eco Starter', threshold: '0 – 100 pts', color: 'from-emerald-400 to-teal-500', icon: Sparkles, desc: 'Introductory level for newly registered campus members participating in waste segregation.' },
            { name: 'Eco Explorer', threshold: '101 – 250 pts', color: 'from-teal-500 to-cyan-600', icon: Award, desc: 'Active participants with regular verified cycle commutes and recycling contributions.' },
            { name: 'Eco Champion', threshold: '251 – 500 pts', color: 'from-blue-500 to-indigo-600', icon: Flame, desc: 'Consistent green contributors who maintain trees and volunteer in campus campaigns.' },
            { name: 'Eco Legend', threshold: '500+ pts', color: 'from-purple-500 to-amber-500', icon: Zap, desc: 'Elite campus sustainability leaders awarded institutional sustainability honors.' },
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
      {/* EDIT ACTIVITY POINT RULE MODAL (5 REWARD METHODS + FORMULA BUILDER)       */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {editingRule && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-2xl p-6 sm:p-7 rounded-3xl border shadow-2xl overflow-y-auto max-h-[92vh] ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-800 mb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    {editingRule.category_name} &bull; Rule #{editingRule.rule_id}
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

              <form onSubmit={handleInitiateSaveRule} className="flex flex-col gap-4 text-xs">
                {/* 5 Reward Methods Selection Grid */}
                <div>
                  <label className="block font-semibold mb-1 text-gray-700 dark:text-gray-300">
                    Select Reward Calculation Method *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                      { id: 'fixed', title: 'Method A: Fixed Points', desc: 'Flat points per verified activity' },
                      { id: 'points_per_unit', title: 'Method B: Points Per Unit', desc: 'Points = Quantity × Points/Unit' },
                      { id: 'tier_based', title: 'Method C: Tier-Based', desc: 'Reward based on quantity ranges' },
                      { id: 'base_plus_quantity', title: 'Method D: Base + Quantity', desc: 'Base points + Quantity bonus' },
                      { id: 'custom_formula', title: 'Method E: Custom Formula', desc: 'Expression builder with MIN, MAX' },
                    ].map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setEditMethod(m.id);
                          setFormulaValidationResult(null);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          editMethod === m.id
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-transparent text-gray-700 dark:text-gray-300 border-gray-300 dark:border-[#1E4336] hover:bg-emerald-500/5'
                        }`}
                      >
                        <span className="block font-bold text-[11px]">{m.title}</span>
                        <span className={`text-[10px] block mt-0.5 ${editMethod === m.id ? 'text-emerald-100' : 'text-gray-400'}`}>
                          {m.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* METHOD A: FIXED POINTS CONFIGURATION */}
                {editMethod === 'fixed' && (
                  <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336] flex flex-col gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Fixed Eco Points Awarded *</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={editFixedPoints}
                        onChange={(e) => setEditFixedPoints(e.target.value)}
                        className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                          isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-300 text-gray-900'
                        }`}
                        required
                      />
                    </div>
                  </div>
                )}

                {/* METHOD B: POINTS PER UNIT CONFIGURATION */}
                {(editMethod === 'points_per_unit' || editMethod === 'quantity_based') && (
                  <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336] flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">Points per Verified Unit *</label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={editPointsPerUnit}
                          onChange={(e) => setEditPointsPerUnit(e.target.value)}
                          className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                            isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-300 text-gray-900'
                          }`}
                          required
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Unit Label (e.g. kg, km, trees)</label>
                        <input
                          type="text"
                          value={editUnit}
                          onChange={(e) => setEditUnit(e.target.value)}
                          placeholder="e.g. kg, litres, km"
                          className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                            isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* METHOD C: TIER-BASED REWARDS TABLE */}
                {editMethod === 'tier_based' && (
                  <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336] flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <label className="block font-semibold text-gray-700 dark:text-gray-300">
                        Configured Reward Ranges / Tiers
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const lastMax = editTiers.length > 0 ? (editTiers[editTiers.length - 1].max || 10) : 0;
                          setEditTiers([...editTiers, { min: lastMax, max: lastMax + 5, points: 25 }]);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Tier Range</span>
                      </button>
                    </div>

                    <div className="divide-y divide-gray-200 dark:divide-gray-800 border rounded-xl overflow-hidden bg-white dark:bg-[#0B231B]">
                      {editTiers.map((tier, idx) => (
                        <div key={idx} className="p-2.5 flex items-center gap-2">
                          <span className="text-[10px] font-bold text-gray-400 w-8">#{idx + 1}</span>
                          <div className="flex items-center gap-1">
                            <span className="text-gray-400 text-[10px]">Min:</span>
                            <input
                              type="number"
                              min="0"
                              step="0.5"
                              value={tier.min}
                              onChange={(e) => {
                                const copy = [...editTiers];
                                copy[idx].min = parseFloat(e.target.value) || 0;
                                setEditTiers(copy);
                              }}
                              className="w-16 p-1 text-xs rounded border border-gray-300 dark:border-gray-700 bg-transparent text-center"
                            />
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="text-gray-400 text-[10px]">Max:</span>
                            <input
                              type="text"
                              value={tier.max === null || tier.max === undefined ? '' : tier.max}
                              placeholder="∞"
                              onChange={(e) => {
                                const copy = [...editTiers];
                                const v = e.target.value.trim();
                                copy[idx].max = v === '' ? null : parseFloat(v);
                                setEditTiers(copy);
                              }}
                              className="w-16 p-1 text-xs rounded border border-gray-300 dark:border-gray-700 bg-transparent text-center"
                            />
                          </div>
                          <div className="flex items-center gap-1 ml-auto">
                            <span className="text-gray-400 text-[10px]">Points:</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={tier.points}
                              onChange={(e) => {
                                const copy = [...editTiers];
                                copy[idx].points = parseInt(e.target.value, 10) || 0;
                                setEditTiers(copy);
                              }}
                              className="w-16 p-1 text-xs font-bold text-emerald-600 rounded border border-gray-300 dark:border-gray-700 bg-transparent text-center"
                            />
                          </div>
                          {editTiers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setEditTiers(editTiers.filter((_, i) => i !== idx))}
                              className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* METHOD D: BASE POINTS + QUANTITY BONUS */}
                {editMethod === 'base_plus_quantity' && (
                  <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336] flex flex-col gap-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">Base Reward Points</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={editBasePoints}
                          onChange={(e) => setEditBasePoints(e.target.value)}
                          className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                            isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Points Per Unit</label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={editPointsPerUnit}
                          onChange={(e) => setEditPointsPerUnit(e.target.value)}
                          className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                            isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">Unit Label</label>
                        <input
                          type="text"
                          value={editUnit}
                          onChange={(e) => setEditUnit(e.target.value)}
                          placeholder="e.g. kg"
                          className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                            isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-300 text-gray-900'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* METHOD E: CUSTOM FORMULA BUILDER */}
                {editMethod === 'custom_formula' && (
                  <div className="p-4 rounded-2xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336] flex flex-col gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-gray-700 dark:text-gray-300">
                          Custom Mathematical Formula Expression *
                        </label>
                        <button
                          type="button"
                          onClick={handleValidateFormula}
                          disabled={validatingFormula}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>{validatingFormula ? 'Checking...' : 'Validate Formula'}</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={editFormulaExpression}
                        onChange={(e) => {
                          setEditFormulaExpression(e.target.value);
                          setFormulaValidationResult(null);
                        }}
                        placeholder="e.g. MIN(10 + (verified_quantity * 5), 50)"
                        className={`w-full p-2.5 font-mono text-xs rounded-xl border focus:outline-none ${
                          isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-emerald-400' : 'bg-white border-gray-300 text-emerald-700'
                        }`}
                      />
                    </div>

                    {/* Quick Formula Variable & Operator Buttons */}
                    <div>
                      <span className="text-[10px] font-bold text-gray-400 block mb-1">Insert Variables & Functions:</span>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                        {[
                          'verified_quantity',
                          'base_points',
                          'points_per_unit',
                          'max_points',
                          'MIN(',
                          'MAX(',
                          '+',
                          '-',
                          '*',
                          '/',
                        ].map(token => (
                          <button
                            key={token}
                            type="button"
                            onClick={() => {
                              setEditFormulaExpression(prev => `${prev ? prev + ' ' : ''}${token}`);
                              setFormulaValidationResult(null);
                            }}
                            className="px-2 py-1 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 border border-emerald-500/30 cursor-pointer"
                          >
                            {token}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Common Limits: Max Points, Min Quantity, Earning Limits */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Max Points Cap (per activity)</label>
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
                    <label className="block font-semibold mb-1">Minimum Eligible Qty</label>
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

                  <div>
                    <label className="block font-semibold mb-1">Monthly Earning Limit</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={editMonthlyLimit}
                      placeholder="Optional"
                      onChange={(e) => setEditMonthlyLimit(e.target.value)}
                      className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                        isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>
                </div>

                {/* ========================================================================= */}
                {/* LIVE "TEST YOUR POINTS FORMULA" PREVIEW BOX (Requirement 7.1)             */}
                {/* ========================================================================= */}
                <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-[#07241A] border border-emerald-200 dark:border-[#1E4336]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 text-xs">
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Test Your Points Formula</span>
                    </span>
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      Live Dynamic Preview
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">
                        Enter Sample Quantity ({editUnit || 'units'}):
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={formulaTestQty}
                        onChange={(e) => {
                          setFormulaTestQty(parseFloat(e.target.value) || 0);
                          setFormulaValidationResult(null);
                        }}
                        className="w-full p-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0B231B] text-xs font-bold"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/70 dark:bg-[#0B231B]/80 border border-emerald-200 dark:border-emerald-800 flex flex-col justify-center">
                      <span className="text-[10px] text-gray-400 block">Calculated Reward:</span>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="text-xl font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400">
                          {livePreview.points} Eco Points
                        </span>
                        {livePreview.isCapped && (
                          <span className="text-[10px] font-bold text-amber-600 bg-amber-100 dark:bg-amber-950 px-1.5 py-0.5 rounded">
                            Capped
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5 truncate">
                        {livePreview.formula}
                      </span>
                    </div>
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
                    placeholder="e.g. Adjusted points based on Campus Sustainability Committee resolution..."
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071B15] border-[#1E4336] text-white' : 'bg-[#F8FAF7] border-gray-300 text-gray-900'
                    }`}
                    required
                  />
                </div>

                {/* Modal Action Buttons */}
                <div className="mt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingRule(null)}
                    className="px-4 py-2 rounded-xl border text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-xs"
                  >
                    Save Rule
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MANDATORY TWO-STEP CONFIRMATION MODAL (Section: Additional Requirement)   */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {confirmModalOpen && editingRule && pendingRulePayload && (
          <div className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-lg p-6 sm:p-7 rounded-3xl border shadow-2xl overflow-y-auto max-h-[90vh] ${
                isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-emerald-300 text-gray-900'
              }`}
            >
              {/* Warning Header */}
              <div className="flex items-start gap-3.5 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold font-['Outfit'] text-[#172B22] dark:text-white">
                    Confirm Points Rule Change
                  </h3>
                  <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-0.5">
                    ⚠ You are about to modify the Eco Points reward system.
                  </p>
                </div>
              </div>

              <p className="text-xs text-gray-600 dark:text-gray-300 mb-4 leading-relaxed">
                Changing this rule will affect <strong>future eligible activity approvals</strong>. Previously awarded points and historical ledger transactions will remain strictly unchanged.
              </p>

              {/* Major Change Alert if applicable */}
              {isMajorChange && (
                <div className="p-3 mb-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>This change may significantly affect future student Eco Points balances and leaderboard rankings.</span>
                </div>
              )}

              {/* Side-by-Side Comparison Table */}
              <div className="border border-gray-200 dark:border-[#1E4336] rounded-2xl overflow-hidden mb-4 text-xs">
                <table className="w-full text-left">
                  <thead className={`border-b ${isDarkMode ? 'bg-[#071B15] text-gray-400' : 'bg-[#F8FAF7] text-gray-600'}`}>
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Configuration</th>
                      <th className="py-2.5 px-3 font-semibold">Current Rule</th>
                      <th className="py-2.5 px-3 font-semibold text-emerald-600 dark:text-emerald-400">Proposed New Rule</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-gray-500">Activity</td>
                      <td className="py-2.5 px-3">{editingRule.activity_name}</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-600">{editingRule.activity_name}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-gray-500">Reward Method</td>
                      <td className="py-2.5 px-3 font-mono">{editingRule.reward_method || 'fixed'}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-emerald-600">{pendingRulePayload.rewardMethod}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-gray-500">Points / Formula</td>
                      <td className="py-2.5 px-3 font-mono">
                        {editingRule.reward_method === 'fixed'
                          ? `${editingRule.fixed_points} pts`
                          : `${editingRule.points_per_unit} pts/unit`}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-emerald-600">
                        {pendingRulePayload.rewardMethod === 'fixed'
                          ? `${pendingRulePayload.fixedPoints} pts`
                          : pendingRulePayload.rewardMethod === 'custom_formula'
                          ? pendingRulePayload.formulaExpression
                          : pendingRulePayload.rewardMethod === 'tier_based'
                          ? `${editTiers.length} tier ranges`
                          : `${pendingRulePayload.pointsPerUnit} pts/unit`}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-gray-500">Maximum Points</td>
                      <td className="py-2.5 px-3">{editingRule.maximum_points || '—'} pts</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-600">{pendingRulePayload.maximumPoints || '—'} pts</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-gray-500">Rule Status</td>
                      <td className="py-2.5 px-3">{editingRule.is_enabled ? 'Enabled' : 'Disabled'}</td>
                      <td className="py-2.5 px-3 font-bold text-emerald-600">{pendingRulePayload.isEnabled ? 'Enabled' : 'Disabled'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Sample Calculation Comparison */}
              <div className="p-3 mb-4 rounded-xl bg-gray-50 dark:bg-[#071B15] border border-gray-200 dark:border-[#1E4336] text-xs">
                <span className="text-[10px] font-bold text-gray-400 block mb-1">
                  Sample Impact Comparison (Test Quantity: {formulaTestQty} {editUnit || 'units'}):
                </span>
                <div className="flex items-center justify-between text-[11px]">
                  <span>Previous Award: <strong>{calculateTestReward(editingRule.reward_method || 'fixed', formulaTestQty, { fixedPoints: editingRule.fixed_points, pointsPerUnit: editingRule.points_per_unit, maxPoints: editingRule.maximum_points }).points} pts</strong></span>
                  <span className="text-gray-400">&rarr;</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">New Award: <strong>{livePreview.points} pts</strong></span>
                </div>
              </div>

              <div className="text-[11px] text-gray-400 mb-4">
                <span>Reason: <em>"{pendingRulePayload.changeReason}"</em></span>
              </div>

              {/* Confirmation Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                >
                  Cancel – Keep Existing Rule
                </button>
                <button
                  type="button"
                  disabled={ruleSaving}
                  onClick={handleConfirmSaveRule}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-extrabold text-xs transition-colors cursor-pointer shadow-md flex items-center gap-1.5"
                >
                  {ruleSaving ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving to MySQL...</span>
                    </>
                  ) : (
                    <span>Yes, Confirm Changes</span>
                  )}
                </button>
              </div>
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
                    const prev = typeof h.previous_configuration === 'string' ? JSON.parse(h.previous_configuration) : (h.previous_configuration || {});
                    const next = typeof h.new_configuration === 'string' ? JSON.parse(h.new_configuration) : (h.new_configuration || {});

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
                            <span className="truncate block">
                              {prev.reward_method === 'fixed' ? `${prev.fixed_points} pts fixed` : prev.reward_method === 'custom_formula' ? prev.formula_expression : `${prev.points_per_unit || 0} pts/unit`}
                            </span>
                          </div>
                          <div>
                            <span className="text-emerald-600 dark:text-emerald-400 block text-[10px]">Updated To:</span>
                            <span className="font-bold truncate block">
                              {next.reward_method === 'fixed' ? `${next.fixed_points} pts fixed` : next.reward_method === 'custom_formula' ? next.formula_expression : `${next.points_per_unit || 0} pts/unit`}
                            </span>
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
