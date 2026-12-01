import React from 'react';
import { Filter, RotateCcw } from 'lucide-react';

export default function AnalyticsFilters({
  filters = {},
  onChange,
  onReset,
  showDepartment = true,
  showCampaign = true,
  showPeriod = true,
  showDateRange = true,
  showWasteCategory = false,
  showActivityType = false,
  departments = [
    'All',
    'Computer Science',
    'Environmental Science',
    'Renewable Energy',
    'Ecology',
    'Department of Environmental Studies',
  ],
  campaigns = [
    { id: 'All', title: 'All Campaigns' },
    { id: 'camp-cleanup-2026', title: 'Campus Cleanup Drive' },
    { id: 'camp-tree-plantation-2026', title: 'Tree Plantation Week' },
    { id: 'camp-save-water-2027', title: 'Save Water Campaign' },
    { id: 'camp-e-waste-drive-2026', title: 'Campus E-Waste Marathon' },
  ],
}) {
  const handleFieldChange = (field, val) => {
    onChange?.({ ...filters, [field]: val });
  };

  return (
    <div className="w-full p-4 rounded-2xl border bg-white dark:bg-[#0B231B] border-gray-200 dark:border-[#1E4336] shadow-xs mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
          <Filter className="w-4 h-4" />
          <span>Analytics Filters</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Period selector */}
          {showPeriod && (
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400">Period:</span>
              <select
                value={filters.period || 'Monthly'}
                onChange={(e) => handleFieldChange('period', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500"
              >
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </div>
          )}

          {/* Date range */}
          {showDateRange && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-500 dark:text-gray-400">From:</span>
                <input
                  type="date"
                  value={filters.startDate || ''}
                  onChange={(e) => handleFieldChange('startDate', e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 text-xs focus:outline-emerald-500 cursor-pointer"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-gray-500 dark:text-gray-400">To:</span>
                <input
                  type="date"
                  value={filters.endDate || ''}
                  onChange={(e) => handleFieldChange('endDate', e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] text-gray-800 dark:text-gray-200 text-xs focus:outline-emerald-500 cursor-pointer"
                />
              </div>
            </>
          )}

          {/* Department selector */}
          {showDepartment && (
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400">Department:</span>
              <select
                value={filters.department || 'All'}
                onChange={(e) => handleFieldChange('department', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500 max-w-[150px] truncate"
              >
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Waste Category selector */}
          {(showWasteCategory || filters.wasteCategory !== undefined) && (
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400">Waste:</span>
              <select
                value={filters.wasteCategory || 'All'}
                onChange={(e) => handleFieldChange('wasteCategory', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500"
              >
                <option value="All">All Categories</option>
                <option value="Plastic">Plastic</option>
                <option value="Glass">Glass</option>
                <option value="Paper">Paper</option>
                <option value="Metal">Metal</option>
                <option value="E-waste">E-waste</option>
              </select>
            </div>
          )}

          {/* Activity Type selector */}
          {(showActivityType || filters.activityType !== undefined) && (
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400">Action:</span>
              <select
                value={filters.activityType || 'All'}
                onChange={(e) => handleFieldChange('activityType', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500"
              >
                <option value="All">All Actions</option>
                <option value="Waste collected">Collected</option>
                <option value="Waste segregated">Segregated</option>
                <option value="Waste sent for recycling">Sent for Recycling</option>
              </select>
            </div>
          )}

          {/* Campaign selector */}
          {showCampaign && (
            <div className="flex items-center gap-1.5">
              <span className="text-gray-500 dark:text-gray-400">Campaign:</span>
              <select
                value={filters.campaignId || 'All'}
                onChange={(e) => handleFieldChange('campaignId', e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-[#1E4336] bg-gray-50 dark:bg-[#071813] font-medium text-gray-800 dark:text-gray-200 cursor-pointer focus:outline-emerald-500 max-w-[160px] truncate"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Reset button */}
          {onReset && (
            <button
              onClick={onReset}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white border border-gray-200 dark:border-[#1E4336] transition-colors cursor-pointer"
              title="Reset Filters"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
