import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart2,
  Trees,
  Recycle,
  Zap,
  Leaf,
  Droplets,
  CheckCircle2,
  Clock,
  Info,
  ExternalLink,
  ChevronRight,
  RotateCcw,
  BookOpen,
  Calendar,
  Layers,
  ShieldCheck,
  AlertCircle,
  X,
  FileText,
  TrendingUp,
  Bike,
} from 'lucide-react';
import {
  fetchStudentImpactSummaryApi,
  fetchStudentImpactHistoryApi,
  fetchOfficialFactorsApi,
  fetchStudentImpactDistributionApi,
} from '../services/activities';

/**
 * Responsive SVG Doughnut Chart Component for Student Impact Dashboard
 * Displays proportional arcs, interactive hover states, dynamic center text, and legend
 */
function StudentDoughnutCard({
  title,
  subtitle,
  items = [],
  totalValue = 0,
  totalUnit = '',
  centerLabel = 'Total',
  emptyMessage = 'No data available',
  emptySubtext = '',
  emptyIcon: EmptyIcon = CheckCircle2,
  isDarkMode = false,
  formatValue = (v) => v,
  footerNote = '',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const numericTotal = Number(totalValue) || 0;
  const hasData = numericTotal > 0 && items.some(
    (it) => Number(it.value !== undefined ? it.value : (it.count !== undefined ? it.count : (it.quantity !== undefined ? it.quantity : (it.approvedQuantity || it.approvedActivityCount || 0)))) > 0
  );

  const size = 190;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Compute slices
  let cumulativeOffset = 0;
  const slices = items.map((item, idx) => {
    const val = Number(
      item.value !== undefined
        ? item.value
        : (item.count !== undefined
            ? item.count
            : (item.quantity !== undefined
                ? item.quantity
                : (item.approvedQuantity || item.approvedActivityCount || 0)))
    );
    const name = item.name || item.category || item.wasteType || `Category ${idx + 1}`;
    const pct = item.percentage !== undefined
      ? item.percentage
      : (numericTotal > 0 ? Math.round((val / numericTotal) * 1000) / 10 : 0);
    const ratio = numericTotal > 0 ? Math.max(0, val / numericTotal) : 0;
    const arcLength = ratio * circumference;
    const offset = cumulativeOffset;
    cumulativeOffset += arcLength;

    return {
      ...item,
      name,
      val,
      pct,
      arcLength,
      offset,
      color: item.color || '#10B981',
      unit: item.unit || item.standardizedUnit || totalUnit,
    };
  });

  const activeSlice = hoveredIdx !== null && slices[hoveredIdx] ? slices[hoveredIdx] : null;

  return (
    <div
      className={`rounded-3xl border p-6 shadow-xs flex flex-col justify-between transition-all ${
        isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
      }`}
    >
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h3
              className={`text-base sm:text-lg font-bold font-['Outfit'] tracking-tight ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}
            >
              {title}
            </h3>
            {subtitle && (
              <span className="text-xs text-gray-400 font-normal block mt-0.5">
                {subtitle}
              </span>
            )}
          </div>
          {numericTotal > 0 && (
            <span
              className={`text-xs font-bold px-3 py-1 rounded-xl shrink-0 ${
                isDarkMode
                  ? 'bg-[#153A2A] text-emerald-400 border border-[#235841]'
                  : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
              }`}
            >
              {formatValue(numericTotal)} {totalUnit}
            </span>
          )}
        </div>

        {/* Content */}
        {!hasData ? (
          <div className="py-12 flex flex-col items-center justify-center text-center px-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-3 ${
                isDarkMode ? 'bg-[#153A2A] text-emerald-400' : 'bg-[#EAF8EC] text-emerald-600'
              }`}
            >
              <EmptyIcon className="w-6 h-6" />
            </div>
            <p className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`}>
              {emptyMessage}
            </p>
            {emptySubtext && (
              <p className="text-xs text-gray-400 max-w-sm">
                {emptySubtext}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-2">
            {/* SVG Doughnut */}
            <div className="relative select-none shrink-0" style={{ width: size, height: size }}>
              <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                {/* Background Track */}
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={isDarkMode ? '#173E30' : '#F1F5F9'}
                  strokeWidth={strokeWidth}
                />

                {/* Slices rotated -90deg so arc starts at 12 o'clock */}
                <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
                  {slices.map((slice, i) => {
                    if (slice.val <= 0) return null;
                    const isHovered = hoveredIdx === i;
                    return (
                      <circle
                        key={slice.name || i}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                        strokeDasharray={`${slice.arcLength} ${circumference}`}
                        strokeDashoffset={-slice.offset}
                        className="transition-all duration-200 cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(i)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      />
                    );
                  })}
                </g>
              </svg>

              {/* Center Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-3">
                <span
                  className={`text-xl sm:text-2xl font-black font-['Outfit'] tracking-tight ${
                    isDarkMode ? 'text-white' : 'text-[#0F392B]'
                  }`}
                >
                  {activeSlice
                    ? `${formatValue(activeSlice.val)} ${activeSlice.unit}`
                    : `${formatValue(numericTotal)} ${totalUnit}`}
                </span>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider max-w-[120px] truncate mt-0.5">
                  {activeSlice
                    ? `${activeSlice.name} (${activeSlice.pct}%)`
                    : centerLabel}
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex flex-col gap-2 w-full max-w-[270px] text-xs">
              {slices.map((slice, i) => {
                const isHovered = hoveredIdx === i;
                return (
                  <div
                    key={slice.name || i}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all ${
                      isHovered
                        ? (isDarkMode ? 'bg-[#153A2A]' : 'bg-gray-100')
                        : 'hover:bg-gray-50 dark:hover:bg-[#153A2A]/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate mr-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className={`truncate font-medium ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                        {slice.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-right shrink-0">
                      <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                        {formatValue(slice.val)} {slice.unit}
                      </span>
                      <span className="text-[11px] font-semibold text-gray-400 min-w-[42px] text-right">
                        ({slice.pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div
        className={`mt-5 pt-3.5 border-t text-[11px] text-gray-400 flex items-center justify-between ${
          isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'
        }`}
      >
        <span>{footerNote}</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0 ml-2">
          <ShieldCheck className="w-3.5 h-3.5" />
          Verified
        </span>
      </div>
    </div>
  );
}

export default function ImpactPlaceholder({ user, isDarkMode = false, onNavigateToTab }) {
  const [impactData, setImpactData] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [officialFactors, setOfficialFactors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCalcModal, setSelectedCalcModal] = useState(null);
  const [showMethodologyGuide, setShowMethodologyGuide] = useState(false);
  const [selectedTrendMetric, setSelectedTrendMetric] = useState('all'); // 'all' | 'co2' | 'waste' | 'energy' | 'water' | 'trees'

  const loadImpactData = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setError(null);
    try {
      const [sumRes, histRes, factRes, distRes] = await Promise.all([
        fetchStudentImpactSummaryApi(),
        fetchStudentImpactHistoryApi(),
        fetchOfficialFactorsApi(),
        fetchStudentImpactDistributionApi(),
      ]);

      if (sumRes.success && sumRes.impact) {
        const impactMerged = {
          ...sumRes.impact,
          ...(distRes?.success ? {
            activityDistribution: distRes.activityDistribution || sumRes.impact.activityDistribution,
            totalApprovedActivities: distRes.totalApprovedActivities !== undefined ? distRes.totalApprovedActivities : sumRes.impact.totalApprovedActivities,
            wasteSegregation: distRes.wasteSegregation || sumRes.impact.wasteSegregation,
            totalApprovedWasteKg: distRes.totalApprovedWasteKg !== undefined ? distRes.totalApprovedWasteKg : sumRes.impact.totalApprovedWasteKg,
          } : {}),
        };
        setImpactData(impactMerged);
      } else {
        setError('Unable to load your environmental impact metrics. Please try again.');
      }

      if (histRes.success && Array.isArray(histRes.history)) {
        setHistoryList(histRes.history);
      }

      if (factRes.success && Array.isArray(factRes.factors)) {
        setOfficialFactors(factRes.factors);
      }
    } catch (err) {
      console.error('[Impact Dashboard] Load error:', err);
      setError('Unable to load your environmental impact information. Please try again.');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadImpactData();
  }, [loadImpactData]);

  // Real-time synchronization on window focus, visibility change, and events
  useEffect(() => {
    const handleFocus = () => loadImpactData(true);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadImpactData(true);
      }
    };
    const handleDataUpdated = () => {
      loadImpactData(true);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('ecotrack:data-updated', handleDataUpdated);
    window.addEventListener('ecotrack:activity-status-changed', handleDataUpdated);
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadImpactData(true);
      }
    }, 10000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('ecotrack:data-updated', handleDataUpdated);
      window.removeEventListener('ecotrack:activity-status-changed', handleDataUpdated);
      clearInterval(intervalId);
    };
  }, [loadImpactData]);

  // Environmental Contribution Metric Cards (Derived strictly from verified MySQL records)
  // Preserves 5 verified impact cards; "Verified Waste Recycled" and "Verified Energy Saved" are removed from UI per specification
  const metricCards = useMemo(() => {
    const data = impactData || {};
    return [
      {
        id: 'trees',
        title: 'Verified Trees Planted',
        value: Number(data.verifiedTreesPlanted || 0).toLocaleString('en-IN'),
        unit: Number(data.verifiedTreesPlanted || 0) === 1 ? 'native sapling' : 'native saplings',
        icon: Trees,
        color: 'text-[#16A34A]',
        bg: 'bg-[#EAF8EC]',
        border: 'border-[#C6EED0]',
        standardLabel: 'National Afforestation Protocol',
        authority: 'Ministry of Environment, Forest and Climate Change',
        infoKey: 'MOEFCC_TREE_AFFORESTATION',
      },
      {
        id: 'water',
        title: 'Verified Water Conserved',
        value: Number(data.verifiedWaterConservedL || 0).toLocaleString('en-IN', { maximumFractionDigits: 1 }),
        unit: 'litres conserved',
        icon: Droplets,
        color: 'text-[#0284C7]',
        bg: 'bg-[#E0F2FE]',
        border: 'border-[#BAE6FD]',
        standardLabel: 'CWC Water Audit Protocol',
        authority: 'Central Water Commission, Ministry of Jal Shakti',
        infoKey: 'CWC_WATER_CONSERVATION',
      },
      {
        id: 'co2',
        title: 'Estimated CO₂ Avoided',
        value: Number(data.estimatedCO2AvoidedKg || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 }),
        unit: 'kg CO₂ equivalent',
        icon: Leaf,
        color: 'text-[#7E22CE]',
        bg: 'bg-[#F2EDFC]',
        border: 'border-[#DDD2F9]',
        standardLabel: 'Electricity & Transport Baselines',
        authority: 'CEA & Transport Emission Framework',
        infoKey: 'CEA_GRID_ELECTRICITY_2025_26',
      },
      {
        id: 'transport',
        title: 'Verified Sustainable Distance',
        value: Number(data.totalDistanceTravelledKm || 0).toLocaleString('en-IN', { maximumFractionDigits: 1 }),
        unit: 'km travelled',
        icon: Bike,
        color: 'text-[#0284C7]',
        bg: 'bg-[#E9F4FE]',
        border: 'border-[#C3E1FA]',
        standardLabel: 'Approximate Baseline v1.0',
        authority: 'Transport Emission Framework',
        infoKey: 'TRANSPORT_BASELINE_PETROL_CAR',
      },
      {
        id: 'activities',
        title: 'Approved Activities',
        value: Number(data.approvedActivitiesCount || 0).toLocaleString('en-IN'),
        unit: 'verified submissions',
        icon: CheckCircle2,
        color: 'text-[#059669]',
        bg: 'bg-[#ECFDF5]',
        border: 'border-[#A7F3D0]',
        standardLabel: 'Institutional Verification',
        authority: 'EcoTrack Campus Review Board',
        infoKey: null,
      },
    ];
  }, [impactData]);

  // Activity distribution across the 5 standard categories
  const activityDistributionList = useMemo(() => {
    if (impactData?.activityDistribution && impactData.activityDistribution.length > 0) {
      return impactData.activityDistribution;
    }
    return [
      { category: 'Waste & Recycling', count: 0, percentage: 0, color: '#0284C7' },
      { category: 'Tree Planting & Biodiversity', count: 0, percentage: 0, color: '#16A34A' },
      { category: 'Sustainable Transport', count: 0, percentage: 0, color: '#10B981' },
      { category: 'Energy & Water Conservation', count: 0, percentage: 0, color: '#F59E0B' },
      { category: 'Community & Awareness', count: 0, percentage: 0, color: '#8B5CF6' },
    ];
  }, [impactData?.activityDistribution]);

  // Waste segregation breakdown across Plastic, Glass, Paper, E-waste, and Metal
  const wasteSegregationList = useMemo(() => {
    if (impactData?.wasteSegregation && impactData.wasteSegregation.length > 0) {
      return impactData.wasteSegregation;
    }
    return [
      { wasteType: 'Plastic', category: 'Plastic', quantity: 0, unit: 'kg', percentage: 0, color: '#0284C7' },
      { wasteType: 'Glass', category: 'Glass', quantity: 0, unit: 'kg', percentage: 0, color: '#10B981' },
      { wasteType: 'Paper', category: 'Paper', quantity: 0, unit: 'kg', percentage: 0, color: '#F59E0B' },
      { wasteType: 'E-waste', category: 'E-waste', quantity: 0, unit: 'kg', percentage: 0, color: '#EC4899' },
    ];
  }, [impactData?.wasteSegregation]);

  // Open calculation modal for a specific factor or impact entry
  const handleOpenFactorInfo = (factorKey) => {
    const factor = officialFactors.find((f) => f.factor_key === factorKey);
    if (factor) {
      setSelectedCalcModal({
        isFactorDirect: true,
        factorName: factor.factor_name,
        authority: factor.authority,
        version: factor.version,
        financialYear: factor.financial_year,
        numericalValue: factor.numerical_value,
        unit: factor.unit,
        sourceUrl: factor.source_url,
        description: factor.methodology_description,
      });
    }
  };

  const handleOpenActivityCalc = (item) => {
    setSelectedCalcModal({
      isFactorDirect: false,
      activityName: item.activity_name,
      categoryName: item.category_name,
      impactType: item.impact_type,
      impactQuantity: item.impact_quantity,
      impactUnit: item.impact_unit,
      formula: item.calculation_formula,
      method: item.calculation_method,
      factor: item.emission_factor,
      factorUnit: item.emission_factor_unit,
      version: item.emission_factor_version,
      financialYear: item.applicable_financial_year,
      authority: item.emission_factor_source,
      sourceUrl: item.source_url,
      isEstimated: Boolean(item.is_estimated),
      equipmentName: item.equipment_name,
      ratedPowerWatts: item.rated_power_watts,
      operatingHours: item.operating_hours,
      assumptions: item.assumptions,
      verificationStatus: item.verification_status,
      transportMethod: item.transport_method,
      baselineTransportMode: item.baseline_transport_mode || item.logged_baseline_transport,
      distanceKm: item.distance_km,
      emissionFactorGPerKm: item.emission_factor_g_per_km,
      calculatedAt: item.calculated_at,
    });
  };

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. Header Banner */}
      <div
        className={`rounded-3xl border p-6 sm:p-8 mb-8 shadow-xs transition-colors ${
          isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
        }`}
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="max-w-3xl">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold mb-2 uppercase tracking-wider ${
                isDarkMode
                  ? 'bg-[#153A2A] text-[#4ADE80] border border-[#235841]'
                  : 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Government of India Carbon & Environmental Accounting</span>
            </div>
            <h1
              className={`text-2xl sm:text-3xl font-extrabold font-['Outfit'] ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}
            >
              Environmental Progress & Impact Matrix
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1.5 leading-relaxed">
              Consolidated, scientifically defensible metrics based on Central Electricity Authority (CEA Version 22.0,
              FY 2025–26), Bureau of Energy Efficiency (BEE), Central Water Commission (CWC), and MoEFCC standards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setShowMethodologyGuide(!showMethodologyGuide)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 transition-colors cursor-pointer ${
                showMethodologyGuide
                  ? 'bg-[#16A34A] text-white border-[#16A34A]'
                  : isDarkMode
                  ? 'bg-[#16382B] border-[#1B4335] text-[#4ADE80] hover:bg-[#1E4D3A]'
                  : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D] hover:bg-[#DCFCE7]'
              }`}
              title="View documented calculation standards"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{showMethodologyGuide ? 'Hide Standards' : 'Official Standards'}</span>
            </button>

            <button
              onClick={() => loadImpactData()}
              disabled={loading}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                isDarkMode
                  ? 'bg-[#153A2A] border-[#235841] text-[#E2E8F0] hover:text-white'
                  : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300'
              }`}
              title="Refresh environmental calculations from MySQL"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#16A34A]' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Official Standards Collapsible Guide */}
        {showMethodologyGuide && (
          <div
            className={`mt-6 pt-5 border-t grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs ${
              isDarkMode ? 'border-[#1B4335] text-gray-300' : 'border-gray-100 text-gray-600'
            }`}
          >
            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-[#F9FBFA] border-[#E2E8F0]'}`}>
              <div className="flex items-center gap-2 font-bold mb-1 text-[#7E22CE]">
                <Leaf className="w-4 h-4" />
                <span>CEA CO₂ Emission Factor</span>
              </div>
              <p className="text-[11px] leading-relaxed mb-2">
                <strong>0.675 kg CO₂/kWh</strong> (Weighted average grid factor, CEA CDM Database Version 22.0, FY 2025–26).
              </p>
              <span className="text-[10px] text-gray-400 block mb-1">
                Strict rule: Applied strictly to verified electricity savings. Never applied to waste, trees, or water.
              </span>
              <a
                href="https://cea.nic.in/cdm-co2-baseline-database/?lang=en"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-[#7E22CE] font-semibold inline-flex items-center gap-1 hover:underline mt-1"
              >
                CEA Portal <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-[#F9FBFA] border-[#E2E8F0]'}`}>
              <div className="flex items-center gap-2 font-bold mb-1 text-[#D97706]">
                <Zap className="w-4 h-4" />
                <span>BEE Energy Efficiency</span>
              </div>
              <p className="text-[11px] leading-relaxed mb-2">
                Baseline (kWh) − Actual (kWh), or Equipment Power (W) × Saved Operating Time (h) ÷ 1000.
              </p>
              <span className="text-[10px] text-gray-400 block mb-1">
                Engineering estimates are clearly flagged as &quot;Estimated&quot; with rated wattage and operating duration.
              </span>
              <a
                href="https://beeindia.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-[#D97706] font-semibold inline-flex items-center gap-1 hover:underline mt-1"
              >
                BEE Guidelines <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-[#F9FBFA] border-[#E2E8F0]'}`}>
              <div className="flex items-center gap-2 font-bold mb-1 text-[#0284C7]">
                <Droplets className="w-4 h-4" />
                <span>CWC Water Audit</span>
              </div>
              <p className="text-[11px] leading-relaxed mb-2">
                Baseline Water Use (L) − Actual Water Use (L) per Central Water Commission draft audit protocols.
              </p>
              <span className="text-[10px] text-gray-400 block mb-1">
                Arbitrary litres are not awarded for leak reporting or awareness without physical measurement.
              </span>
              <a
                href="https://cwc.gov.in/sites/default/files/DraftGuideline_Water_Audit.pdf"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-[#0284C7] font-semibold inline-flex items-center gap-1 hover:underline mt-1"
              >
                CWC Audit PDF <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-[#F9FBFA] border-[#E2E8F0]'}`}>
              <div className="flex items-center gap-2 font-bold mb-1 text-[#16A34A]">
                <Trees className="w-4 h-4" />
                <span>MoEFCC Waste & Trees</span>
              </div>
              <p className="text-[11px] leading-relaxed mb-2">
                Physical recycling weight (kg) per SWM Rules 2016. Direct count of native tree saplings planted.
              </p>
              <span className="text-[10px] text-gray-400 block mb-1">
                Waste and tree counts are physical metrics and kept separate from unverified CO₂ figures.
              </span>
              <a
                href="https://moef.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-[#16A34A] font-semibold inline-flex items-center gap-1 hover:underline mt-1"
              >
                MoEFCC Portal <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Error State Banner */}
      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 flex items-center justify-between text-xs sm:text-sm text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => loadImpactData()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. Loading State: Skeleton Cards */}
      {loading && !impactData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className={`p-5 rounded-3xl border animate-pulse flex items-center gap-4 ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-gray-100'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-gray-200 dark:bg-gray-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-800 rounded-md w-1/3" />
                <div className="h-6 bg-gray-200 dark:bg-gray-800 rounded-md w-1/2" />
                <div className="h-2 bg-gray-200 dark:bg-gray-800 rounded-md w-2/3" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Metrics Row: 5 Verified Environmental Contribution Cards */}
      {impactData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 mb-8">
          {metricCards.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.id}
                className={`p-5 rounded-3xl border shadow-xs relative flex flex-col justify-between transition-all ${
                  isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : `bg-white ${m.border}`
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 border ${
                        isDarkMode ? 'bg-[#0D231C] border-[#1E4336] text-[#4ADE80]' : `${m.bg} ${m.color} ${m.border}`
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs text-gray-400 font-medium block">
                        {m.title}
                      </span>
                      <div className="flex items-baseline gap-1.5 mt-0.5">
                        <span
                          className={`text-2xl font-black font-['Outfit'] tracking-tight ${
                            isDarkMode ? 'text-white' : 'text-[#0F392B]'
                          }`}
                        >
                          {m.value}
                        </span>
                        <span className="text-[11px] text-gray-400 font-medium">
                          {m.unit}
                        </span>
                      </div>
                    </div>
                  </div>

                  {m.infoKey && (
                    <button
                      onClick={() => handleOpenFactorInfo(m.infoKey)}
                      className={`p-1.5 rounded-lg text-gray-400 hover:text-[#16A34A] dark:hover:text-[#4ADE80] transition-colors cursor-pointer ${
                        isDarkMode ? 'hover:bg-[#153A2A]' : 'hover:bg-gray-100'
                      }`}
                      title={`Inspect ${m.standardLabel} calculation`}
                      aria-label="View calculation methodology"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div
                  className={`pt-2.5 border-t flex items-center justify-between text-[10px] ${
                    isDarkMode ? 'border-[#1B4335] text-gray-400' : 'border-gray-100 text-gray-500'
                  }`}
                >
                  <span className="truncate max-w-[200px]" title={m.authority}>
                    {m.standardLabel}
                  </span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Verified
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3b. Student Impact Doughnut Charts: My Activity Distribution & My Waste Segregation */}
      {impactData && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Chart 1: My Activity Distribution */}
          <StudentDoughnutCard
            title="My Activity Distribution"
            subtitle="Distribution of approved activities across campus action tracks"
            items={activityDistributionList}
            totalValue={impactData.totalApprovedActivities || 0}
            totalUnit="activities"
            centerLabel="Total Approved"
            emptyMessage="No approved activities yet. Start logging your sustainability actions!"
            emptySubtext="Once your submitted activities are verified and approved by the campus board, your category distribution will appear here."
            emptyIcon={CheckCircle2}
            isDarkMode={isDarkMode}
            formatValue={(v) => Number(v || 0).toLocaleString('en-IN')}
            footerNote="Verified submissions across all 5 standard sustainability tracks."
          />

          {/* Chart 2: My Waste Segregation */}
          <StudentDoughnutCard
            title="My Waste Segregation"
            subtitle="Quantities of approved waste segregated and diverted from landfills"
            items={wasteSegregationList}
            totalValue={impactData.totalApprovedWasteKg || 0}
            totalUnit="kg"
            centerLabel="Total Waste"
            emptyMessage="No approved waste segregation records yet."
            emptySubtext="Log your plastic, glass, paper, e-waste, or metal recycling activities in Track Activities to see your waste segregation breakdown."
            emptyIcon={Recycle}
            isDarkMode={isDarkMode}
            formatValue={(v) => Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            footerNote="Physical materials diverted from landfills per MoEFCC SWM guidelines."
          />
        </div>
      )}

      {/* 4. Impact Breakdown & Stream Distribution */}
      {impactData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          {/* Left Column: Waste Stream Segregation Breakdown */}
          <div
            className={`lg:col-span-4 rounded-3xl border p-6 shadow-xs flex flex-col justify-between ${
              isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className={`text-base font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                    Waste Material Diversion
                  </h3>
                  <span className="text-xs text-gray-400">
                    Segregated recyclable streams per Solid Waste Management Rules 2016
                  </span>
                </div>
                <span className="text-xs font-bold text-[#0284C7] bg-[#E9F4FE] dark:bg-[#0C2B3E] px-2.5 py-1 rounded-lg">
                  {impactData.verifiedWasteRecycledKg} kg Total
                </span>
              </div>

              {impactData.wasteBreakdown?.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-400">
                  No verified waste recycling activities recorded yet.
                </div>
              ) : (
                <div className="space-y-3 mt-4">
                  {impactData.wasteBreakdown.map((stream, idx) => {
                    const totalWaste = impactData.verifiedWasteRecycledKg || 1;
                    const pct = Math.min(100, Math.round((stream.quantityKg / totalWaste) * 100));
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-semibold ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                            {stream.material}
                          </span>
                          <span className="font-bold text-gray-400">
                            {stream.quantityKg} kg ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-[#183E30] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8] transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={`mt-5 pt-4 border-t text-[11px] text-gray-400 ${isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'}`}>
              Physical weights diverted from campus municipal landfill streams. Recycled kilograms are reported purely as material savings and not conflated with carbon emissions.
            </div>
          </div>

          {/* Middle Column: Sustainable Transport & Commute Impact */}
          <div
            className={`lg:col-span-4 rounded-3xl border p-6 shadow-xs flex flex-col justify-between ${
              isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className={`text-base font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                    Sustainable Transport & Commute
                  </h3>
                  <span className="text-xs text-gray-400">
                    Verified non-motorized journeys & baseline displacement
                  </span>
                </div>
                <span className="text-xs font-bold text-[#0284C7] bg-[#E9F4FE] dark:bg-[#0C2B3E] px-2.5 py-1 rounded-lg">
                  {impactData.totalDistanceTravelledKm || 0} km Total
                </span>
              </div>

              {(!impactData.transportBreakdown || impactData.transportBreakdown.length === 0) ? (
                <div className="py-8 text-center text-xs text-gray-400">
                  No verified sustainable transport activities logged yet.
                </div>
              ) : (
                <div className="space-y-3 mt-4">
                  {impactData.transportBreakdown.map((t, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-semibold ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>
                          {t.method}
                        </span>
                        <span className="font-bold text-gray-400">
                          {t.distanceKm} km &bull; {t.tripsCount} trip{t.tripsCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-400">
                        <span>Displacement impact:</span>
                        <span className="font-semibold text-purple-600 dark:text-purple-400">
                          {t.co2AvoidedKg > 0 ? `~${t.co2AvoidedKg} kg CO₂ avoided` : 'Distance recorded'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* How is this calculated? Transparency Info Box */}
            <div
              className={`mt-4 p-3 rounded-2xl border text-[11px] leading-relaxed ${
                isDarkMode
                  ? 'bg-[#153A2A]/40 border-[#235841] text-emerald-300'
                  : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold mb-0.5">
                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                <span>How is this calculated?</span>
              </div>
              <p className="text-[10px] leading-relaxed">
                Estimated CO₂ avoided is calculated by comparing your sustainable journey with the emissions of an alternative petrol vehicle journey. The result uses an approximate emission factor and should be treated as an estimate, not an exact measurement.
              </p>
              <div className="mt-1 pt-1 border-t border-emerald-200/50 dark:border-emerald-800/50 flex flex-wrap gap-2 text-[9px] font-semibold">
                <span>Petrol Car: ~120 g/km</span>
                <span>&bull;</span>
                <span>Petrol 2-Wheeler: ~40 g/km</span>
                <span>&bull;</span>
                <span>Cycling/Walking: 0 g/km</span>
              </div>
            </div>
          </div>

          {/* Right Column: Category Distribution */}
          <div
            className={`lg:col-span-4 rounded-3xl border p-6 shadow-xs flex flex-col justify-between ${
              isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className={`text-base font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
                    Category Activity Summary
                  </h3>
                  <span className="text-xs text-gray-400">
                    Verification status across all five campus environmental action tracks
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                {(impactData.categoryBreakdown || []).map((cat) => (
                  <div
                    key={cat.category_id}
                    className={`p-3 rounded-2xl border flex items-center justify-between text-xs transition-colors ${
                      isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-[#F9FBFA] border-[#E2E8F0]'
                    }`}
                  >
                    <div>
                      <span className={`font-semibold block ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                        {cat.category_name}
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {cat.total_activities} logged &bull; {cat.approved_activities} approved &bull; {cat.pending_activities} pending
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        cat.approved_activities > 0
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {cat.approved_activities} Verified
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className={`mt-5 pt-4 border-t text-[11px] text-gray-400 ${isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'}`}>
              Institutional multi-track tracking ensures verified participation across all green action pillars.
            </div>
          </div>
        </div>
      )}

      {/* 5. Impact History Table & View Calculation Drawer */}
      <div
        className={`rounded-3xl border p-6 sm:p-7 shadow-xs mb-8 transition-colors ${
          isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-white border-[#E5E9E5]'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className={`text-lg font-bold font-['Outfit'] ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
              Verified Sustainability Action History
            </h3>
            <span className="text-xs text-gray-400">
              Institutional records of your approved activities, physical contributions, and calculation formulas
            </span>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            {historyList.length} Verified Records
          </span>
        </div>

        {historyList.length === 0 ? (
          <div className="py-12 text-center">
            <div
              className={`w-14 h-14 rounded-3xl mx-auto flex items-center justify-center mb-3 ${
                isDarkMode ? 'bg-[#0D231C] text-[#22C55E]' : 'bg-[#EAF8EC] text-[#16A34A]'
              }`}
            >
              <Leaf className="w-7 h-7" />
            </div>
            <h4 className={`text-base font-bold font-['Outfit'] mb-1 ${isDarkMode ? 'text-white' : 'text-[#0F392B]'}`}>
              No activities logged yet.
            </h4>
            <p className="text-xs text-gray-400 max-w-sm mx-auto mb-5">
              Start tracking your environmental actions to see your contributions here.
            </p>
            {onNavigateToTab && (
              <button
                onClick={() => onNavigateToTab('activities')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#16A34A] hover:bg-[#15803D] shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Track Activities</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b text-gray-400 font-bold uppercase text-[10px] tracking-wider ${
                  isDarkMode ? 'border-[#1B4335]' : 'border-gray-100'
                }`}>
                  <th className="pb-3 px-3">Activity & Category</th>
                  <th className="pb-3 px-3">Verified Impact</th>
                  <th className="pb-3 px-3">Quantity & Unit</th>
                  <th className="pb-3 px-3">Calculation Type</th>
                  <th className="pb-3 px-3">Approval Date</th>
                  <th className="pb-3 px-3 text-right">Calculation Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1A3D2F]">
                {historyList.map((item) => {
                  const isEst = Boolean(item.is_estimated);
                  let impactLabel = '—';
                  let impactBadgeColor = 'text-gray-500 bg-gray-100 dark:bg-gray-800';

                  if (item.impact_type === 'co2_avoided') {
                    impactLabel = `${item.impact_quantity} kg CO₂`;
                    impactBadgeColor = 'text-purple-600 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800';
                  } else if (item.impact_type === 'electricity_saved') {
                    impactLabel = `${item.impact_quantity} kWh`;
                    impactBadgeColor = 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800';
                  } else if (item.impact_type === 'water_conserved') {
                    impactLabel = `${item.impact_quantity} L`;
                    impactBadgeColor = 'text-sky-600 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800';
                  } else if (item.impact_type === 'waste_recycled') {
                    impactLabel = `${item.impact_quantity} kg (${item.waste_type || 'Waste'})`;
                    impactBadgeColor = 'text-blue-600 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800';
                  } else if (item.impact_type === 'trees_planted') {
                    impactLabel = `${item.impact_quantity} Trees`;
                    impactBadgeColor = 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800';
                  }

                  return (
                    <tr
                      key={item.impact_id}
                      className={`hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors ${
                        isDarkMode ? 'text-gray-200' : 'text-gray-700'
                      }`}
                    >
                      <td className="py-3 px-3">
                        <span className={`font-semibold block ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
                          {item.activity_name}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {item.category_name}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${impactBadgeColor}`}>
                          {impactLabel}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-gray-400">
                        {item.logged_quantity} {item.logged_unit || ''}
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isEst
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {isEst ? 'Estimated' : 'Measured'}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-gray-400 text-[11px]">
                        {item.approval_date ? new Date(item.approval_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Verified'}
                      </td>

                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => handleOpenActivityCalc(item)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            isDarkMode
                              ? 'bg-[#16382B] text-[#4ADE80] hover:bg-[#1E4D3A]'
                              : 'bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>View Calculation</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 6. View Calculation Transparency Modal */}
      {selectedCalcModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div
            className={`w-full max-w-lg rounded-3xl border shadow-xl p-6 sm:p-7 relative max-h-[90vh] overflow-y-auto ${
              isDarkMode ? 'bg-[#0D241B] border-[#183B2E] text-white' : 'bg-white border-gray-200 text-gray-800'
            }`}
          >
            <button
              onClick={() => setSelectedCalcModal(null)}
              className="absolute top-5 right-5 p-1 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {selectedCalcModal.isFactorDirect ? (
              // Direct Official Factor Information Modal
              <div>
                <div className="flex items-center gap-2 mb-2 text-[#16A34A]">
                  <BookOpen className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">Official Factor Standard</span>
                </div>
                <h3 className="text-lg font-black font-['Outfit'] mb-3">
                  {selectedCalcModal.factorName}
                </h3>

                <div className={`p-4 rounded-2xl border text-xs space-y-2 mb-4 ${
                  isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Authority:</span>
                    <span className="font-semibold text-right">{selectedCalcModal.authority}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Version & FY:</span>
                    <span className="font-semibold">{selectedCalcModal.version} (FY {selectedCalcModal.financialYear})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Baseline Value:</span>
                    <span className="font-bold text-emerald-500">{selectedCalcModal.numericalValue} {selectedCalcModal.unit}</span>
                  </div>
                </div>

                <div className="text-xs text-gray-400 leading-relaxed mb-4">
                  <span className="font-bold block text-gray-700 dark:text-gray-200 mb-1">Methodology Overview:</span>
                  {selectedCalcModal.description}
                </div>

                <a
                  href={selectedCalcModal.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#15803D] transition-colors"
                >
                  <span>Verify at Official Source</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              // Individual Activity Calculation Transparency Modal
              <div>
                <div className="flex items-center gap-2 mb-2 text-emerald-500">
                  <ShieldCheck className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">Calculation Audit Trail</span>
                </div>
                <h3 className="text-lg font-black font-['Outfit'] mb-1">
                  {selectedCalcModal.activityName}
                </h3>
                <span className="text-xs text-gray-400 block mb-4">
                  Category: {selectedCalcModal.categoryName} &bull; Type:{' '}
                  <span className={selectedCalcModal.isEstimated ? 'text-amber-500 font-bold' : 'text-emerald-500 font-bold'}>
                    {selectedCalcModal.isEstimated ? 'Engineering Estimate' : 'Direct Measured'}
                  </span>
                </span>

                <div className={`p-4 rounded-2xl border text-xs space-y-2.5 mb-4 ${
                  isDarkMode ? 'bg-[#122E23] border-[#1B4335]' : 'bg-[#F9FBFA] border-gray-200'
                }`}>
                  <div>
                    <span className="text-gray-400 block text-[10px] uppercase font-bold mb-0.5">Applied Formula</span>
                    <span className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400 block">
                      {selectedCalcModal.formula}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/40 dark:border-gray-800">
                    <div>
                      <span className="text-gray-400 block text-[10px]">Impact Quantity</span>
                      <span className="font-bold text-sm">
                        {selectedCalcModal.impactQuantity} {selectedCalcModal.impactUnit}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">Emission Factor</span>
                      <span className="font-bold text-sm">
                        {selectedCalcModal.factor ? `${selectedCalcModal.factor} ${selectedCalcModal.factorUnit || ''}` : '1.0 (Direct Unit)'}
                      </span>
                    </div>
                  </div>

                  {selectedCalcModal.ratedPowerWatts && (
                    <div className="pt-2 border-t border-gray-200/40 dark:border-gray-800">
                      <span className="text-gray-400 block text-[10px]">Equipment Assumptions</span>
                      <span className="text-[11px] font-medium">
                        {selectedCalcModal.equipmentName || 'Equipment'}: {selectedCalcModal.ratedPowerWatts}W rated power &bull; {selectedCalcModal.operatingHours} hours operating duration.
                      </span>
                    </div>
                  )}

                  {selectedCalcModal.transportMethod && (
                    <div className="pt-2 border-t border-gray-200/40 dark:border-gray-800">
                      <span className="text-gray-400 block text-[10px]">Sustainable Transport Journey</span>
                      <span className="text-[11px] font-semibold block">
                        Method: {selectedCalcModal.transportMethod} &bull; Distance: {selectedCalcModal.distanceKm || selectedCalcModal.impactQuantity} km
                      </span>
                      {selectedCalcModal.baselineTransportMode && (
                        <span className="text-[10px] text-sky-600 dark:text-sky-400 block mt-0.5">
                          Alternative Vehicle Baseline: {selectedCalcModal.baselineTransportMode} ({selectedCalcModal.emissionFactorGPerKm || selectedCalcModal.factor || 120} g CO₂/km)
                        </span>
                      )}
                    </div>
                  )}

                  {selectedCalcModal.assumptions && (
                    <div className="pt-2 border-t border-gray-200/40 dark:border-gray-800">
                      <span className="text-gray-400 block text-[10px]">Assumptions & Methodology</span>
                      <span className="text-[11px] text-gray-300 dark:text-gray-400 leading-relaxed block">
                        {selectedCalcModal.assumptions}
                      </span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-gray-200/40 dark:border-gray-800 text-[10px] text-gray-400">
                    <div><strong>Authority:</strong> {selectedCalcModal.authority}</div>
                    {selectedCalcModal.version && <div><strong>Standard:</strong> {selectedCalcModal.version} (FY {selectedCalcModal.financialYear})</div>}
                  </div>
                </div>

                {selectedCalcModal.sourceUrl && (
                  <a
                    href={selectedCalcModal.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-xl bg-[#16A34A] text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-[#15803D] transition-colors"
                  >
                    <span>View Official Government Standard</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
