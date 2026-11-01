import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Megaphone,
  Plus,
  Calendar,
  Users,
  Target,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  X,
  Search,
  Filter,
  Eye,
  Edit,
  Leaf,
  MapPin,
  Sparkles,
  Download,
  ChevronRight,
  TrendingUp,
  Recycle,
  TreePine,
  Award,
} from 'lucide-react';
import CampusBannerIllustration from './CampusBannerIllustration';
import {
  fetchAdminCampaignsApi,
  fetchCampaignStatsAndPerformanceApi,
  fetchCampaignParticipantsApi,
  fetchCampaignActivitiesApi,
  createAdminCampaignApi,
  updateAdminCampaignApi,
} from '../../services/admin';

export default function CampaignManagementView({ isDarkMode = false }) {
  // Statistics & Performance State
  const [stats, setStats] = useState({
    totalCampaigns: 0,
    upcoming: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    totalParticipants: 0,
    statusDistribution: [],
    performanceSeries: [],
  });

  // Campaigns list
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState('All'); // 'All' | 'Upcoming' | 'Active' | 'Completed' | 'Cancelled'
  const [searchTerm, setSearchTerm] = useState('');

  // Performance graph controls
  const [perfMetric, setPerfMetric] = useState('participants'); // 'participants' | 'activities' | 'waste' | 'trees' | 'co2e'
  const [perfTimeframe, setPerfTimeframe] = useState('Monthly'); // 'Monthly' | 'Daily' | 'Yearly'
  const [hoveredDataPoint, setHoveredDataPoint] = useState(null);

  // Modal for Create / Edit
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Waste & Recycling');
  const [formStatus, setFormStatus] = useState('Upcoming');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formRegistrationStartDate, setFormRegistrationStartDate] = useState('');
  const [formRegistrationEndDate, setFormRegistrationEndDate] = useState('');
  const [formLocation, setFormLocation] = useState('Main Campus Quadrangle');
  const [formOrganizer, setFormOrganizer] = useState('EcoTrack Campus Green Team');
  const [formTargetParticipants, setFormTargetParticipants] = useState('100');
  const [formImpactGoal, setFormImpactGoal] = useState('100 trees');
  const [formDescription, setFormDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Campaign Detail Inspector Drawer
  const [inspectCampaign, setInspectCampaign] = useState(null);
  const [campaignParticipants, setCampaignParticipants] = useState([]);
  const [campaignActivities, setCampaignActivities] = useState([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  // Load data
  const loadData = async () => {
    setLoading(true);
    try {
      const [campRes, statsRes] = await Promise.all([
        fetchAdminCampaignsApi(),
        fetchCampaignStatsAndPerformanceApi({ metric: perfMetric, timeframe: perfTimeframe }),
      ]);

      if (campRes?.success) {
        setCampaigns(campRes.campaigns || []);
      }
      if (statsRes?.success && statsRes.stats) {
        setStats(statsRes.stats);
      }
    } catch (err) {
      console.error('[Campaign Management] loadData error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open Create Campaign Modal
  const handleOpenCreate = () => {
    setEditingCampaign(null);
    setFormTitle('');
    setFormCategory('Waste & Recycling');
    setFormStatus('Upcoming');
    setFormStartDate(new Date().toISOString().split('T')[0]);
    setFormEndDate('');
    setFormRegistrationStartDate('');
    setFormRegistrationEndDate('');
    setFormLocation('Main Campus Quadrangle');
    setFormOrganizer('EcoTrack Campus Green Team');
    setFormTargetParticipants('100');
    setFormImpactGoal('100 trees');
    setFormDescription('');
    setFormError('');
    setShowModal(true);
  };

  // Open Edit Campaign Modal
  const handleOpenEdit = (camp) => {
    setEditingCampaign(camp);
    setFormTitle(camp.title);
    setFormCategory(camp.category || 'Waste & Recycling');
    setFormStatus(camp.status);
    setFormStartDate(camp.start_date || '');
    setFormEndDate(camp.end_date || '');
    setFormRegistrationStartDate(camp.registration_start_date || camp.registrationStartDate || '');
    setFormRegistrationEndDate(camp.registration_end_date || camp.registrationEndDate || '');
    setFormLocation(camp.location || 'Main Campus');
    setFormOrganizer(camp.organizer || 'EcoTrack Team');
    setFormTargetParticipants(String(camp.target_participants || 100));
    setFormImpactGoal(camp.impact_goal || '');
    setFormDescription(camp.description || '');
    setFormError('');
    setShowModal(true);
  };

  // Submit Create / Edit form
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formTitle.trim()) {
      setFormError('Please enter a campaign name.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingCampaign) {
        const res = await updateAdminCampaignApi(editingCampaign.campaign_id, {
          title: formTitle.trim(),
          category: formCategory,
          status: formStatus,
          startDate: formStartDate,
          endDate: formEndDate,
          registrationStartDate: formRegistrationStartDate || null,
          registrationEndDate: formRegistrationEndDate || null,
          location: formLocation.trim(),
          organizer: formOrganizer.trim(),
          targetParticipants: parseInt(formTargetParticipants, 10) || 100,
          impactGoal: formImpactGoal.trim(),
          description: formDescription.trim(),
        });
        if (res.success) {
          setShowModal(false);
          await loadData();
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
          endDate: formEndDate,
          registrationStartDate: formRegistrationStartDate || null,
          registrationEndDate: formRegistrationEndDate || null,
          location: formLocation.trim(),
          organizer: formOrganizer.trim(),
          targetParticipants: parseInt(formTargetParticipants, 10) || 100,
          impactGoal: formImpactGoal.trim(),
          description: formDescription.trim(),
        });
        if (res.success) {
          setShowModal(false);
          await loadData();
          window.dispatchEvent(new CustomEvent('ecotrack:data-updated'));
        } else {
          setFormError(res.error || 'Failed to create campaign.');
        }
      }
    } catch (err) {
      setFormError('Network error while saving campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  // Inspect Campaign Drawer
  const handleOpenInspector = async (camp) => {
    setInspectCampaign(camp);
    setDrawerLoading(true);
    try {
      const [partsRes, actsRes] = await Promise.all([
        fetchCampaignParticipantsApi(camp.campaign_id),
        fetchCampaignActivitiesApi(camp.campaign_id),
      ]);
      if (partsRes?.success) setCampaignParticipants(partsRes.participants || []);
      if (actsRes?.success) setCampaignActivities(actsRes.activities || []);
    } catch (err) {
      console.error('Failed to load campaign inspection data:', err);
    } finally {
      setDrawerLoading(false);
    }
  };

  // Export Campaign Report to CSV
  const handleExportCampaignReport = (camp) => {
    if (!camp) return;
    const headers = ['Student Name', 'Email', 'Department', 'Role', 'Registration Date', 'Approved Activities', 'Points Earned'];
    const rows = campaignParticipants.map((p) => [
      `"${p.student_name || ''}"`,
      `"${p.student_email || ''}"`,
      `"${p.department || ''}"`,
      `"${p.role || ''}"`,
      `"${p.joined_at || ''}"`,
      p.approved_campaign_activities || 0,
      p.verified_eco_points || 0,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${camp.title.replace(/\s+/g, '_')}_participants.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((camp) => {
      const matchTab = activeTab === 'All' || camp.status === activeTab;
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        (camp.title || '').toLowerCase().includes(q) ||
        (camp.description || '').toLowerCase().includes(q) ||
        (camp.category || '').toLowerCase().includes(q) ||
        (camp.location || '').toLowerCase().includes(q);
      return matchTab && matchSearch;
    });
  }, [campaigns, activeTab, searchTerm]);

  // Performance graph data points
  const graphData = useMemo(() => {
    const list = stats.performanceSeries || [];
    const values = list.map((item) => {
      if (perfMetric === 'participants') return item.participants || 0;
      if (perfMetric === 'activities') return item.activities || 0;
      if (perfMetric === 'waste') return item.waste || 0;
      if (perfMetric === 'trees') return item.trees || 0;
      if (perfMetric === 'co2e') return item.co2e || 0;
      return item.participants || 0;
    });

    const maxVal = Math.max(...values, 100);
    const points = list.map((item, idx) => {
      const val = values[idx];
      const x = 40 + (idx * (560 / 11));
      const y = 200 - ((val / maxVal) * 160);
      return {
        month: item.month,
        val,
        x,
        y,
      };
    });

    const pathD = points.reduce((acc, p, i) => {
      return i === 0 ? `M ${p.x},${p.y}` : `${acc} L ${p.x},${p.y}`;
    }, '');

    const areaD = points.length > 0 ? `${pathD} L ${points[points.length - 1].x},200 L ${points[0].x},200 Z` : '';

    return { points, pathD, areaD, maxVal };
  }, [stats.performanceSeries, perfMetric]);

  // Status helper badge
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Upcoming':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400 border border-blue-300 dark:border-blue-800">
            <Clock className="w-3.5 h-3.5" />
            Upcoming
          </span>
        );
      case 'Active':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
            <Leaf className="w-3.5 h-3.5" />
            Active
          </span>
        );
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-400 border border-teal-300 dark:border-teal-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Completed
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400 border border-rose-300 dark:border-rose-800">
            <XCircle className="w-3.5 h-3.5" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">
            {status}
          </span>
        );
    }
  };

  // Category Icon helper
  const getCategoryIcon = (cat) => {
    const c = (cat || '').toLowerCase();
    if (c.includes('tree') || c.includes('plant')) return TreePine;
    if (c.includes('waste') || c.includes('clean') || c.includes('plastic')) return Recycle;
    return Leaf;
  };

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER BANNER (Matching Panel 3 Reference Image)                  */}
      {/* ========================================================================= */}
      <div className={`relative rounded-3xl border overflow-hidden p-6 sm:p-7 shadow-xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 max-w-xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-2xs">
              <Megaphone className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold font-['Outfit'] text-[#172B22] dark:text-white tracking-tight">
                  Campaign Management
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                  Campus Drives
                </span>
              </div>
              <p className="text-xs text-[#728078] dark:text-gray-400 mt-1">
                Create, manage and track campus sustainability campaigns
              </p>
            </div>
          </div>

          {/* + Create Campaign Button on Top-Right */}
          <button
            onClick={handleOpenCreate}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs shadow-md cursor-pointer transition-all hover:scale-[1.02] shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Campaign</span>
          </button>
        </div>

        {/* Rolling Hills Vector Artwork */}
        <div className="absolute right-0 top-0 bottom-0 w-1/2 max-w-xl pointer-events-none opacity-90 dark:opacity-40 hidden md:block">
          <CampusBannerIllustration className="w-full h-full" />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. FOUR STATISTICS CARDS (Matching Panel 3 Reference Image)              */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Campaigns */}
        <button
          onClick={() => setActiveTab('All')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            activeTab === 'All'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-emerald-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold text-teal-600 uppercase tracking-wider">All</span>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Total Campaigns</div>
          <div className="text-2xl font-black font-['Outfit'] text-[#172B22] dark:text-white mt-1">
            {stats.totalCampaigns}
          </div>
        </button>

        {/* Upcoming */}
        <button
          onClick={() => setActiveTab('Upcoming')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            activeTab === 'Upcoming'
              ? 'ring-2 ring-blue-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-blue-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Upcoming</div>
          <div className="text-2xl font-black font-['Outfit'] text-blue-600 dark:text-blue-400 mt-1">
            {stats.upcoming}
          </div>
        </button>

        {/* Active */}
        <button
          onClick={() => setActiveTab('Active')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            activeTab === 'Active'
              ? 'ring-2 ring-emerald-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-emerald-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </div>
            {stats.active > 0 && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Active</div>
          <div className="text-2xl font-black font-['Outfit'] text-emerald-600 dark:text-emerald-400 mt-1">
            {stats.active}
          </div>
        </button>

        {/* Completed */}
        <button
          onClick={() => setActiveTab('Completed')}
          className={`p-4 rounded-2xl border text-left transition-all duration-200 cursor-pointer shadow-2xs ${
            activeTab === 'Completed'
              ? 'ring-2 ring-teal-500 bg-white dark:bg-[#0E2D22]'
              : 'hover:border-teal-400 bg-white dark:bg-[#0B231B]'
          } ${isDarkMode ? 'border-[#1E4336]' : 'border-[#DCEBDD]'}`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-[#728078] dark:text-gray-400">Completed</div>
          <div className="text-2xl font-black font-['Outfit'] text-teal-600 dark:text-teal-400 mt-1">
            {stats.completed}
          </div>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 3. MID-SECTION: CAMPAIGN PERFORMANCE GRAPH & CAMPAIGN STATUS DOUGHNUT    */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Campaign Performance Graph (2 Cols) */}
        <div className={`p-6 rounded-3xl border shadow-xs lg:col-span-2 flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
        }`}>
          {/* Top Bar with Title and Dropdowns */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-sm font-['Outfit'] text-[#172B22] dark:text-white">
                Campaign Performance
              </h3>
            </div>

            <div className="flex items-center gap-2 text-xs">
              {/* Metric Dropdown */}
              <select
                value={perfMetric}
                onChange={(e) => setPerfMetric(e.target.value)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold focus:outline-none cursor-pointer ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
                }`}
              >
                <option value="participants">Participants</option>
                <option value="activities">Approved Activities</option>
                <option value="waste">Waste Recycled (kg)</option>
                <option value="trees">Trees Planted</option>
                <option value="co2e">CO₂e Avoided (kg)</option>
              </select>

              {/* Timeframe Dropdown */}
              <select
                value={perfTimeframe}
                onChange={(e) => setPerfTimeframe(e.target.value)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold focus:outline-none cursor-pointer ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-gray-200' : 'bg-[#F9FAF8] border-gray-200 text-gray-700'
                }`}
              >
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
          </div>

          {/* SVG Line / Curve Chart matching Reference Image */}
          <div className="relative w-full h-56 pt-2 select-none">
            <svg viewBox="0 0 620 220" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="campGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              {[0, 25, 50, 75, 100].map((tick) => {
                const y = 200 - (tick * 1.6);
                return (
                  <g key={tick}>
                    <line
                      x1="40"
                      y1={y}
                      x2="600"
                      y2={y}
                      stroke={isDarkMode ? '#1E4336' : '#E2E8F0'}
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                    <text
                      x="25"
                      y={y + 3}
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="9"
                      fontWeight="600"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Area fill */}
              {graphData.areaD && (
                <path d={graphData.areaD} fill="url(#campGrad)" />
              )}

              {/* Line Curve */}
              {graphData.pathD && (
                <path
                  d={graphData.pathD}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data points */}
              {graphData.points.map((p, idx) => (
                <g key={idx}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={hoveredDataPoint?.month === p.month ? 6 : 4}
                    fill={isDarkMode ? '#0B231B' : '#FFFFFF'}
                    stroke="#10B981"
                    strokeWidth="2.5"
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredDataPoint(p)}
                    onMouseLeave={() => setHoveredDataPoint(null)}
                  />
                  {/* Month Label */}
                  <text
                    x={p.x}
                    y="218"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="9"
                    fontWeight="600"
                  >
                    {p.month}
                  </text>
                </g>
              ))}
            </svg>

            {/* Hover Tooltip */}
            {hoveredDataPoint && (
              <div
                style={{
                  left: `${(hoveredDataPoint.x / 620) * 100}%`,
                  top: `${(hoveredDataPoint.y / 220) * 100 - 38}%`,
                }}
                className="absolute -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[#063D2C] text-white text-[10px] font-bold shadow-lg pointer-events-none z-20 whitespace-nowrap"
              >
                {hoveredDataPoint.month}: {hoveredDataPoint.val} {perfMetric}
              </div>
            )}
          </div>
        </div>

        {/* Right: Campaign Status Doughnut Chart (1 Col) */}
        <div className={`p-6 rounded-3xl border shadow-xs flex flex-col justify-between ${
          isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-sm font-['Outfit'] text-[#172B22] dark:text-white">
              Campaign Status
            </h3>
            <span className="text-xs text-[#728078] dark:text-gray-400">Total Distribution</span>
          </div>

          <div className="flex flex-col items-center justify-center py-2">
            {/* SVG Doughnut */}
            <div className="relative w-40 h-40 flex items-center justify-center my-2">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="transparent"
                  stroke={isDarkMode ? '#0E2D22' : '#E2E8F0'}
                  strokeWidth="14"
                />
                {stats.totalCampaigns > 0 &&
                  (() => {
                    let acc = 0;
                    return (stats.statusDistribution || []).map((item, i) => {
                      const circ = 2 * Math.PI * 38;
                      const strokeDasharray = `${(item.percentage / 100) * circ} ${circ}`;
                      const strokeDashoffset = -((acc / 100) * circ);
                      acc += item.percentage;
                      return (
                        <circle
                          key={i}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="transparent"
                          stroke={item.color}
                          strokeWidth="14"
                          strokeDasharray={strokeDasharray}
                          strokeDashoffset={strokeDashoffset}
                        />
                      );
                    });
                  })()}
              </svg>

              {/* Center Counter */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-3xl font-black font-['Outfit'] text-[#172B22] dark:text-white leading-none">
                  {stats.totalCampaigns}
                </span>
                <span className="text-[10px] font-bold text-[#728078] dark:text-gray-400 mt-1 uppercase tracking-wider">
                  Total
                </span>
              </div>
            </div>

            {/* Legend List */}
            <div className="w-full space-y-1.5 text-xs mt-3">
              {(stats.statusDistribution || []).map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-1 border-b border-gray-100 dark:border-[#1E4336] last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-gray-700 dark:text-gray-300 font-medium">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-gray-900 dark:text-white">{item.count}</span>
                    <span className="text-gray-400 text-[11px] w-8 text-right">{item.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. TABS & SEARCH BAR                                                     */}
      {/* ========================================================================= */}
      <div className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 shadow-2xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        {/* Status Tabs matching Reference Image */}
        <div className="flex items-center gap-1.5 text-xs font-semibold overflow-x-auto">
          {['All Campaigns', 'Upcoming', 'Active', 'Completed', 'Cancelled'].map((tabLabel) => {
            const rawStatus = tabLabel === 'All Campaigns' ? 'All' : tabLabel;
            const isSel = activeTab === rawStatus;
            return (
              <button
                key={tabLabel}
                onClick={() => setActiveTab(rawStatus)}
                className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  isSel
                    ? 'bg-[#16A34A] text-white shadow-xs'
                    : isDarkMode
                    ? 'text-gray-400 hover:text-white hover:bg-[#071F17]'
                    : 'text-gray-600 hover:text-[#172B22] hover:bg-gray-100'
                }`}
              >
                {tabLabel}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search campaigns..."
            className={`w-full pl-9 pr-3 py-1.5 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 transition-colors ${
              isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-[#172B22]'
            }`}
          />
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. CAMPAIGNS TABLE (Matching Panel 3 Reference Columns)                  */}
      {/* ========================================================================= */}
      <div className={`rounded-3xl border overflow-hidden shadow-xs ${
        isDarkMode ? 'bg-[#0B231B] border-[#1E4336]' : 'bg-white border-[#DCEBDD]'
      }`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={`border-b ${
              isDarkMode ? 'bg-[#061D15] border-[#1E4336] text-gray-400' : 'bg-[#F8FAF7] border-[#DCEBDD] text-[#728078]'
            }`}>
              <tr>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Campaign</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Goal</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Participants</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Duration</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px]">Status</th>
                <th className="py-3.5 px-5 font-bold tracking-wider uppercase text-[10px] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading sustainability campaigns from MySQL...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="max-w-sm mx-auto flex flex-col items-center">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
                        <Megaphone className="w-7 h-7" />
                      </div>
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white">No campaigns found</h3>
                      <p className="text-xs text-gray-400 mt-1">
                        There are currently no campaigns matching your selected criteria.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((camp) => {
                  const CategoryIcon = getCategoryIcon(camp.category);
                  return (
                    <tr
                      key={camp.campaign_id}
                      className="hover:bg-[#F3F8F0]/60 dark:hover:bg-[#0E2D22]/50 transition-colors"
                    >
                      {/* Campaign Info */}
                      <td className="py-3.5 px-5 max-w-sm">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <CategoryIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-sm text-[#172B22] dark:text-white block">
                              {camp.title}
                            </span>
                            <span className="text-[11px] text-[#728078] dark:text-gray-400 block truncate max-w-xs mt-0.5">
                              {camp.description || 'A campus-wide sustainability drive'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Goal */}
                      <td className="py-3.5 px-5 font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {camp.impact_goal || '—'}
                      </td>

                      {/* Participants */}
                      <td className="py-3.5 px-5 font-bold text-[#172B22] dark:text-gray-200">
                        {camp.participantsCount || 0}
                      </td>

                      {/* Duration */}
                      <td className="py-3.5 px-5 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {camp.start_date ? `${camp.start_date} – ${camp.end_date || 'Ongoing'}` : 'Nov 10 – Nov 16, 2026'}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-5">
                        {getStatusBadge(camp.status)}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenInspector(camp)}
                            title="Inspect Campaign Details & Participants"
                            className="p-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(camp)}
                            title="Edit Campaign"
                            className="p-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] text-gray-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer transition-colors"
                          >
                            <Edit className="w-4 h-4" />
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

      {/* ========================================================================= */}
      {/* 6. CREATE / EDIT CAMPAIGN MODAL                                          */}
      {/* ========================================================================= */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`max-w-lg w-full p-6 sm:p-7 rounded-3xl border shadow-2xl overflow-y-auto max-h-[90vh] ${
              isDarkMode ? 'bg-[#0B231B] border-[#1E4336] text-white' : 'bg-white border-gray-200 text-[#172B22]'
            }`}
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-[#1E4336] mb-4">
              <div>
                <h3 className="text-lg font-bold font-['Outfit']">
                  {editingCampaign ? 'Edit Campaign' : 'Create New Campaign'}
                </h3>
                <p className="text-xs text-[#728078] dark:text-gray-400 mt-0.5">
                  Institutional sustainability drive on BMSCE campus
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Campaign Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Green Week Campus Drive"
                  className={`w-full p-2.5 rounded-xl border focus:outline-none focus:border-emerald-500 ${
                    isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
                  >
                    <option value="Waste & Recycling">Waste & Recycling</option>
                    <option value="Tree Planting & Biodiversity">Tree Planting</option>
                    <option value="Sustainable Transport">Sustainable Transport</option>
                    <option value="Energy & Water Conservation">Energy & Water</option>
                    <option value="Community & Awareness">Community Drive</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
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
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1 text-xs">
                    Registration Opens (Optional)
                  </label>
                  <input
                    type="date"
                    value={formRegistrationStartDate}
                    onChange={(e) => setFormRegistrationStartDate(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1 text-xs">
                    Registration Closes (Optional)
                  </label>
                  <input
                    type="date"
                    value={formRegistrationEndDate}
                    onChange={(e) => setFormRegistrationEndDate(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="e.g. Campus Quadrangle"
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Target Impact Goal
                  </label>
                  <input
                    type="text"
                    value={formImpactGoal}
                    onChange={(e) => setFormImpactGoal(e.target.value)}
                    placeholder="e.g. 100 trees, 500 kg"
                    className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                      isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Organizer / Responsible Dept
                </label>
                <input
                  type="text"
                  value={formOrganizer}
                  onChange={(e) => setFormOrganizer(e.target.value)}
                  placeholder="e.g. EcoTrack Green Council"
                  className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                    isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                  }`}
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Campaign Description
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Explain campaign guidelines, student eligibility, and instructions..."
                  rows={3}
                  className={`w-full p-2.5 rounded-xl border focus:outline-none ${
                    isDarkMode ? 'bg-[#071F17] border-[#1E4336] text-white' : 'bg-[#F9FAF8] border-gray-200 text-gray-800'
                  }`}
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-[#1E4336] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#1E4336] font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold cursor-pointer shadow-md transition-colors"
                >
                  {submitting ? 'Saving...' : editingCampaign ? 'Update Campaign' : 'Publish Campaign'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. CAMPAIGN DETAIL / INSPECTOR DRAWER                                     */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {inspectCampaign && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInspectCampaign(null)}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className={`relative z-10 w-full max-w-lg h-full overflow-y-auto flex flex-col justify-between shadow-2xl ${
                isDarkMode ? 'bg-[#0B231B] border-l border-[#1E4336] text-[#E2E8F0]' : 'bg-white border-l border-[#DCEBDD] text-[#172B22]'
              }`}
            >
              <div className="p-6 border-b border-gray-100 dark:border-[#1E4336] flex items-center justify-between sticky top-0 bg-white dark:bg-[#0B231B] z-10">
                <div>
                  <h2 className="text-xl font-bold font-['Outfit']">{inspectCampaign.title}</h2>
                  <p className="text-xs text-[#728078] dark:text-gray-400 mt-0.5">
                    Organizer: {inspectCampaign.organizer || 'EcoTrack Green Team'}
                  </p>
                </div>
                <button
                  onClick={() => setInspectCampaign(null)}
                  className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6 flex-1">
                {/* Status & Schedule Card */}
                <div className={`p-4 rounded-2xl border space-y-3 ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Campaign Overview</span>
                    {getStatusBadge(inspectCampaign.status)}
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-gray-400 block">Duration</span>
                      <span className="font-semibold">{inspectCampaign.start_date} – {inspectCampaign.end_date || 'Ongoing'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 block">Location</span>
                      <span className="font-semibold">{inspectCampaign.location || 'Campus Quad'}</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300 pt-2 border-t border-gray-200 dark:border-[#1E4336]">
                    {inspectCampaign.description}
                  </p>
                </div>

                {/* Target Progress Bar */}
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">Verified Target Progress</span>
                    <span className="font-bold text-emerald-600">Goal: {inspectCampaign.impact_goal || '100%'}</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min((inspectCampaign.verifiedActivities || 0) * 15, 100)}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-400">
                    <span>{inspectCampaign.verifiedActivities || 0} approved activities</span>
                    <span>{inspectCampaign.participantsCount || 0} registered participants</span>
                  </div>
                </div>

                {/* Registered Participants Roster */}
                <div className={`p-4 rounded-2xl border space-y-3 ${
                  isDarkMode ? 'bg-[#071F17] border-[#1E4336]' : 'bg-[#F8FAF7] border-[#E2E8F0]'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Registered Participants ({campaignParticipants.length})
                    </span>
                    <button
                      onClick={() => handleExportCampaignReport(inspectCampaign)}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Export Roster</span>
                    </button>
                  </div>

                  {drawerLoading ? (
                    <div className="text-xs text-gray-400 py-4 text-center">Loading participants from MySQL...</div>
                  ) : campaignParticipants.length === 0 ? (
                    <div className="text-xs text-gray-400 py-3 text-center">No student participation records yet.</div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {campaignParticipants.map((p) => (
                        <div key={p.participant_id} className="p-2.5 rounded-xl bg-white dark:bg-[#0B231B] border border-gray-100 dark:border-[#1E4336] flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold block">{p.student_name}</span>
                            <span className="text-[10px] text-gray-400">{p.department} &bull; {p.role}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-bold text-emerald-600 block">+{p.verified_eco_points} pts</span>
                            <span className="text-[10px] text-gray-400">{p.approved_campaign_activities} acts</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div className="p-6 border-t border-gray-100 dark:border-[#1E4336] bg-white dark:bg-[#0B231B] sticky bottom-0 z-10 flex items-center gap-3">
                <button
                  onClick={() => {
                    const nextSt = inspectCampaign.status === 'Active' ? 'Completed' : 'Active';
                    updateAdminCampaignApi(inspectCampaign.campaign_id, { status: nextSt }).then(() => {
                      setInspectCampaign(null);
                      loadData();
                    });
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs shadow-sm cursor-pointer transition-colors"
                >
                  {inspectCampaign.status === 'Active' ? 'Mark Completed' : 'Set as Active'}
                </button>
                <button
                  onClick={() => {
                    handleOpenEdit(inspectCampaign);
                    setInspectCampaign(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#1E4336] text-xs font-semibold hover:bg-gray-50 cursor-pointer"
                >
                  Edit Campaign
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
