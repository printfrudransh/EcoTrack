import React, { useState, useEffect } from 'react';
import { CloudSun, ChevronDown, ChevronUp, BookOpen, CheckCircle, Leaf, ArrowRight } from 'lucide-react';
import BarChart from '../charts/BarChart';
import LineChart from '../charts/LineChart';
import AnalyticsFilters from '../AnalyticsFilters';
import { fetchCarbonAnalyticsApi } from '../../../services/admin';

export default function CarbonImpactAnalytics({ isDarkMode = false }) {
  const [filters, setFilters] = useState({
    period: 'Monthly',
    startDate: '',
    endDate: '',
    department: 'All',
    campaignId: 'All',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMethodology, setShowMethodology] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchCarbonAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load carbon analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const kpis = data?.kpis || {
    totalCo2eAvoidedKg: 0,
    monthlyCo2eAvoidedKg: 0,
    yearlyCo2eAvoidedKg: 0,
    contributingActivities: 0,
  };

  const methodology = data?.methodology || [];

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
            Overview Analytics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
          Carbon Impact Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Quantified environmental footprint reductions and scientifically supported greenhouse gas offsets
        </p>
      </div>

      {/* Filters */}
      <AnalyticsFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters({ period: 'Monthly', startDate: '', endDate: '', department: 'All', campaignId: 'All' })}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Total Estimated CO₂e Avoided</span>
            <CloudSun className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-teal-600 dark:text-teal-400">
            {kpis.totalCo2eAvoidedKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg CO₂e</span>
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Cumulative verified savings</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Monthly Estimated CO₂e Avoided</span>
            <Leaf className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.monthlyCo2eAvoidedKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg CO₂e</span>
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block font-medium">Current calendar month</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Yearly Estimated CO₂e Avoided</span>
            <Leaf className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.yearlyCo2eAvoidedKg.toLocaleString()} <span className="text-sm font-normal text-gray-400">kg CO₂e</span>
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Annualized institutional offset</span>
        </div>

        <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-semibold">Contributing Activities</span>
            <CheckCircle className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white">
            {kpis.contributingActivities}
          </div>
          <span className="text-[11px] text-gray-400 mt-1 block">Submissions with emission factors</span>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Estimated CO₂e Avoided Over Time
          </h2>
          <p className="text-xs text-gray-400 mb-4">Monthly greenhouse gas reductions (kg CO₂e)</p>
          <LineChart data={data?.co2eOverTime || []} unit="kg CO₂e" yAxisLabel="Estimated CO₂e" height={240} />
        </div>

        <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
          <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
            Category-wise Estimated CO₂e
          </h2>
          <p className="text-xs text-gray-400 mb-4">Contribution breakdown by sustainability category</p>
          <BarChart data={data?.categoryWiseCo2e || []} unit="kg CO₂e" yAxisLabel="CO₂e Avoided" height={240} />
        </div>
      </div>

      {/* Campaign Comparison Chart */}
      <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
        <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
          Campaign-wise Estimated CO₂e
        </h2>
        <p className="text-xs text-gray-400 mb-4">Cumulative carbon avoided across campus green drives</p>
        <BarChart data={data?.campaignWiseCo2e || []} unit="kg CO₂e" yAxisLabel="Campaign CO₂e" height={220} />
      </div>

      {/* Expandable Methodology Section */}
      <div className="rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs overflow-hidden">
        <button
          onClick={() => setShowMethodology(!showMethodology)}
          className="w-full p-6 text-left flex items-center justify-between cursor-pointer hover:bg-gray-50/50 dark:hover:bg-[#122E23]/30 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-600 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white">
                Emission Factor Calculation Methodology
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Inspect scientific sources, assumptions, and formulas applied to student action verifications
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-teal-600 dark:text-teal-400">
            <span>{showMethodology ? 'Hide Details' : 'View Standards'}</span>
            {showMethodology ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </button>

        {showMethodology && (
          <div className="p-6 pt-0 border-t border-gray-100 dark:border-[#1E4336]/60 text-xs">
            <div className="p-4 rounded-2xl bg-teal-50 dark:bg-[#071813] border border-teal-200/60 dark:border-[#1E4336] mb-4">
              <p className="text-teal-900 dark:text-teal-200 font-medium leading-relaxed">
                <span className="font-bold">Transparent Reporting Notice:</span> EcoTrack calculates Estimated CO₂e Avoided based on published governmental and multilateral benchmarks (US EPA, DEFRA, IPCC, CEA India). These numbers serve as academic indicators of student climate engagement, not commercial carbon credits.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-[#1E4336] text-gray-400 font-semibold uppercase tracking-wider">
                    <th className="pb-3">Activity Stream</th>
                    <th className="pb-3">Factor</th>
                    <th className="pb-3">Unit</th>
                    <th className="pb-3">Scientific Source</th>
                    <th className="pb-3">Key Assumptions</th>
                    <th className="pb-3 text-right">Last Verified</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#1E4336]/50">
                  {methodology.map((m, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-[#122E23]/30">
                      <td className="py-3 font-bold text-gray-800 dark:text-gray-200">{m.activityType}</td>
                      <td className="py-3 font-semibold text-teal-600 dark:text-teal-400">{m.factorValue}</td>
                      <td className="py-3 text-gray-500">{m.unit}</td>
                      <td className="py-3 text-gray-700 dark:text-gray-300 max-w-[200px]">{m.source}</td>
                      <td className="py-3 text-gray-500 max-w-[260px] leading-relaxed">{m.assumptions}</td>
                      <td className="py-3 text-right text-gray-400">{m.lastUpdated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
