import React, { useState, useEffect } from 'react';
import { Droplet, Zap, CheckCircle2, TrendingUp } from 'lucide-react';
import BarChart from '../charts/BarChart';
import LineChart from '../charts/LineChart';
import AnalyticsFilters from '../AnalyticsFilters';
import { fetchWaterEnergyAnalyticsApi } from '../../../services/admin';

export default function WaterEnergyAnalytics({ isDarkMode = false }) {
  const [filters, setFilters] = useState({
    period: 'Monthly',
    startDate: '',
    endDate: '',
    department: 'All',
    campaignId: 'All',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchWaterEnergyAnalyticsApi(filters);
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error('Failed to load water & energy analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filters]);

  const water = data?.water || {
    unit: 'litres',
    kpis: { totalConserved: 0, monthlyConserved: 0, yearlyConserved: 0, approvedActivities: 0 },
    overTime: [],
    byDepartment: [],
    byCampaign: [],
  };

  const energy = data?.energy || {
    unit: 'kWh',
    kpis: { totalSaved: 0, monthlySaved: 0, yearlySaved: 0, approvedActivities: 0 },
    overTime: [],
    byDepartment: [],
    byCampaign: [],
  };

  return (
    <div className="w-full flex flex-col gap-8">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
            Overview Analytics
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
          Water & Energy Analytics
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          Dedicated, uncoupled metrics for volumetric water conservation and campus electrical load reductions
        </p>
      </div>

      {/* Filters */}
      <AnalyticsFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters({ period: 'Monthly', startDate: '', endDate: '', department: 'All', campaignId: 'All' })}
      />

      {/* ========================================================================= */}
      {/* SECTION 1: WATER CONSERVATION (UNIT: LITRES) */}
      {/* ========================================================================= */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-gray-200 dark:border-[#1E4336]">
          <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
            <Droplet className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Water Conservation Management
            </h2>
            <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold uppercase tracking-wider">
              Unit: Litres (L)
            </span>
          </div>
        </div>

        {/* Water KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-blue-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Total Water Conserved</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-blue-600 dark:text-blue-400 mt-1">
              {water.kpis.totalConserved.toLocaleString()} <span className="text-sm font-normal text-gray-400">litres</span>
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Cumulative verified savings</span>
          </div>

          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-blue-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Monthly Water Conserved</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
              {water.kpis.monthlyConserved.toLocaleString()} <span className="text-sm font-normal text-gray-400">litres</span>
            </div>
            <span className="text-[11px] text-blue-500 mt-1 block font-medium">Current calendar month</span>
          </div>

          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-blue-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Yearly Water Conserved</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
              {water.kpis.yearlyConserved.toLocaleString()} <span className="text-sm font-normal text-gray-400">litres</span>
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Annualized campus volume</span>
          </div>

          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-blue-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Approved Water Activities</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
              {water.kpis.approvedActivities}
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Verified tap audits & leak fixes</span>
          </div>
        </div>

        {/* Water Graphs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
            <h3 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              Water Conserved Over Time
            </h3>
            <p className="text-xs text-gray-400 mb-4">Litres conserved across monthly reporting intervals</p>
            <BarChart data={water.overTime} unit="litres" yAxisLabel="Water Conserved" height={230} barColor="#0284C7" />
          </div>

          <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
            <h3 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              Department-wise Water Conservation
            </h3>
            <p className="text-xs text-gray-400 mb-4">Volume saved per academic block and department</p>
            <BarChart data={water.byDepartment} unit="litres" yAxisLabel="Litres" height={230} barColor="#0284C7" />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: ENERGY SAVINGS (UNIT: kWh) */}
      {/* ========================================================================= */}
      <div className="flex flex-col gap-4 mt-4">
        <div className="flex items-center gap-2.5 pb-2 border-b border-gray-200 dark:border-[#1E4336]">
          <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-['Outfit'] text-gray-900 dark:text-white">
              Energy Conservation & Efficiency
            </h2>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold uppercase tracking-wider">
              Unit: Kilowatt-Hours (kWh)
            </span>
          </div>
        </div>

        {/* Energy KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-amber-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Total Energy Saved</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-amber-500 mt-1">
              {energy.kpis.totalSaved.toLocaleString()} <span className="text-sm font-normal text-gray-400">kWh</span>
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Cumulative verified power reduction</span>
          </div>

          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-amber-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Monthly Energy Saved</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
              {energy.kpis.monthlySaved.toLocaleString()} <span className="text-sm font-normal text-gray-400">kWh</span>
            </div>
            <span className="text-[11px] text-amber-500 mt-1 block font-medium">Current calendar month</span>
          </div>

          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-amber-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Yearly Energy Saved</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
              {energy.kpis.yearlySaved.toLocaleString()} <span className="text-sm font-normal text-gray-400">kWh</span>
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Annualized campus electricity</span>
          </div>

          <div className="p-5 rounded-2xl border bg-white dark:bg-[#0B231B] border-amber-100 dark:border-[#1E4336] shadow-xs">
            <span className="text-xs font-semibold text-gray-400">Approved Energy Activities</span>
            <div className="text-2xl font-extrabold font-['Outfit'] text-gray-900 dark:text-white mt-1">
              {energy.kpis.approvedActivities}
            </div>
            <span className="text-[11px] text-gray-400 mt-1 block">Verified lighting & equipment shutdowns</span>
          </div>
        </div>

        {/* Energy Graphs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
            <h3 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              Energy Saved Over Time
            </h3>
            <p className="text-xs text-gray-400 mb-4">Kilowatt-hours (kWh) conserved over reporting periods</p>
            <BarChart data={energy.overTime} unit="kWh" yAxisLabel="Energy Saved" height={230} barColor="#F59E0B" />
          </div>

          <div className="p-6 rounded-3xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs">
            <h3 className="text-base font-bold font-['Outfit'] text-gray-900 dark:text-white mb-1">
              Department-wise Energy Savings
            </h3>
            <p className="text-xs text-gray-400 mb-4">Electricity conserved by participating departments</p>
            <BarChart data={energy.byDepartment} unit="kWh" yAxisLabel="kWh" height={230} barColor="#F59E0B" />
          </div>
        </div>
      </div>
    </div>
  );
}
