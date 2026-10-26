import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Leaf, 
  ArrowRight, 
  MoreVertical, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  XCircle,
  Calendar,
  Sparkles,
  Info,
  Filter,
  Plus,
  Bus,
  Recycle,
  Zap,
  Users
} from 'lucide-react';
import { 
  ACTIVITY_CATEGORIES, 
  getStoredActivities, 
  saveNewActivity 
} from '../data/activitiesData';
import campusHeaderImg from '../assets/campus-header.jpg';
import CategoryActivityPicker from './CategoryActivityPicker';
import ActivityFormPanel from './ActivityFormPanel';

export default function TrackActivitiesDashboard({ onToast }) {
  const [categories] = useState(ACTIVITY_CATEGORIES);
  const [activitiesList, setActivitiesList] = useState([]);
  
  // Interaction State
  const [selectedCategoryForPicker, setSelectedCategoryForPicker] = useState(null);
  const [activeFormCategory, setActiveFormCategory] = useState(null);
  const [activeFormActivity, setActiveFormActivity] = useState(null);
  const [showViewAllModal, setShowViewAllModal] = useState(false);
  const [activeFilterStatus, setActiveFilterStatus] = useState('All');

  useEffect(() => {
    setActivitiesList(getStoredActivities());
  }, []);

  // Step 1: User clicks a category card -> opens category picker
  const handleCategoryCardClick = (cat) => {
    setSelectedCategoryForPicker(cat);
  };

  // Step 2: User selects specific activity -> opens the Log Activity right panel
  const handleSelectActivity = (activityObj) => {
    const cat = selectedCategoryForPicker;
    setSelectedCategoryForPicker(null);
    setActiveFormCategory(cat);
    setActiveFormActivity(activityObj);
  };

  // Close form
  const handleCloseForm = () => {
    setActiveFormCategory(null);
    setActiveFormActivity(null);
  };

  // Return from form back to category picker
  const handleBackToCategoriesFromForm = () => {
    const currentCat = activeFormCategory;
    handleCloseForm();
    setSelectedCategoryForPicker(currentCat);
  };

  // Form submission success
  const handleActivitySubmitSuccess = (newRecord) => {
    const updated = saveNewActivity(newRecord);
    setActivitiesList(updated);
    handleCloseForm();
    onToast?.({
      type: 'success',
      title: 'Activity Logged!',
      message: `Successfully recorded "${newRecord.activityName}" (${newRecord.points} points awarded).`,
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Approved</span>
          </span>
        );
      case 'Pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#D97706] border border-[#FDE68A]">
            <Clock className="w-3.5 h-3.5" />
            <span>Pending</span>
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
            <XCircle className="w-3.5 h-3.5" />
            <span>Rejected</span>
          </span>
        );
      case 'Flagged':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-orange-50 text-orange-600 border border-orange-200">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Flagged</span>
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
            {status}
          </span>
        );
    }
  };

  const getActivityIcon = (catId) => {
    switch (catId) {
      case 'waste-recycling':
        return <Recycle className="w-4 h-4 text-[#16A34A]" />;
      case 'tree-planting':
        return <Leaf className="w-4 h-4 text-[#15803D]" />;
      case 'sustainable-transport':
        return <Bus className="w-4 h-4 text-[#0284C7]" />;
      case 'energy-water':
        return <Zap className="w-4 h-4 text-[#D97706]" />;
      case 'community-awareness':
        return <Users className="w-4 h-4 text-[#7E22CE]" />;
      default:
        return <Leaf className="w-4 h-4 text-[#16A34A]" />;
    }
  };

  const filteredActivities = activitiesList.filter((item) => {
    if (activeFilterStatus === 'All') return true;
    return item.status === activeFilterStatus;
  });

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">
      
      {/* Main Grid: Left Workspace & Optional Right Form Panel */}
      <div className={`grid grid-cols-1 ${activeFormCategory ? 'xl:grid-cols-12 gap-8' : 'gap-8'}`}>
        
        {/* Left / Main Column */}
        <div className={`${activeFormCategory ? 'xl:col-span-7 2xl:col-span-8' : 'w-full'}`}>
          
          {/* Top Header with Campus Artwork */}
          <div className="relative rounded-3xl overflow-hidden bg-white border border-[#E5E9E5] p-6 sm:p-8 mb-8 shadow-xs">
            
            {/* Campus Header Watercolor Illustration Background */}
            <div className="absolute top-0 right-0 bottom-0 w-full sm:w-[55%] pointer-events-none overflow-hidden opacity-85 sm:opacity-95">
              <img 
                src={campusHeaderImg} 
                alt="College campus greenery illustration" 
                className="w-full h-full object-cover object-right"
              />
              {/* Soft gradient blend from left */}
              <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 sm:via-white/50 to-transparent" />
            </div>

            <div className="relative z-10 max-w-lg">
              <span className="text-[11px] font-bold text-[#16A34A] tracking-[0.25em] uppercase font-['Outfit'] block mb-2">
                TRACK ENVIRONMENTAL ACTIVITIES
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-[#0F392B] font-['Outfit'] tracking-tight leading-[1.08] mb-3">
                Small Actions.<br />
                <span className="text-[#16A34A]">Big Change.</span>
              </h1>
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[#475569] font-medium">
                <Leaf className="w-4 h-4 text-[#16A34A] fill-[#16A34A]/20 flex-shrink-0" />
                <span>Choose a category below to record your environmental actions.</span>
              </div>
            </div>
          </div>

          {/* Category Cards Section */}
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#0F392B] uppercase tracking-wider font-['Outfit']">
                  Activity Categories
                </span>
                <span className="text-xs text-gray-400">({categories.length} available)</span>
              </div>
              <span className="text-xs text-gray-500">
                Click any card to select an activity
              </span>
            </div>

            {/* Row 1: 3 cards on desktop */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 mb-4 sm:mb-5">
              {categories.slice(0, 3).map((cat) => (
                <motion.div
                  key={cat.id}
                  onClick={() => handleCategoryCardClick(cat)}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative rounded-3xl p-5 border cursor-pointer transition-all ${cat.bgClass} ${cat.borderClass} ${cat.cardBorderHover} shadow-xs hover:shadow-md flex flex-col justify-between overflow-hidden group`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-16 h-16 rounded-2xl bg-white/80 p-2 border border-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                      <img src={cat.image} alt={cat.title} className="w-full h-full object-contain" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#0F392B] font-['Outfit'] mb-1 leading-snug">
                      {cat.title}
                    </h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-500 font-medium">
                        {cat.badgeText}
                      </span>
                      <div className={`w-8 h-8 rounded-full ${cat.arrowBg} text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform`}>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Row 2: 2 cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              {categories.slice(3, 5).map((cat) => (
                <motion.div
                  key={cat.id}
                  onClick={() => handleCategoryCardClick(cat)}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative rounded-3xl p-5 border cursor-pointer transition-all ${cat.bgClass} ${cat.borderClass} ${cat.cardBorderHover} shadow-xs hover:shadow-md flex flex-col justify-between overflow-hidden group`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="w-16 h-16 rounded-2xl bg-white/80 p-2 border border-white flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                      <img src={cat.image} alt={cat.title} className="w-full h-full object-contain" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-[#0F392B] font-['Outfit'] mb-1 leading-snug">
                      {cat.title}
                    </h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-500 font-medium">
                        {cat.badgeText}
                      </span>
                      <div className={`w-8 h-8 rounded-full ${cat.arrowBg} text-white flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform`}>
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Recent Activities Section */}
          <div className="bg-white rounded-3xl border border-[#E5E9E5] p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-[#0F392B] font-['Outfit']">
                  Recent Activities
                </h3>
                <span className="text-xs text-gray-400">
                  Logged submissions across the campus community
                </span>
              </div>

              <button
                onClick={() => setShowViewAllModal(true)}
                className="text-xs font-semibold text-[#16A34A] hover:text-[#0F392B] inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Activities Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 text-[11px] font-semibold uppercase tracking-wider">
                    <th className="pb-3 font-medium">Activity</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Quantity</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Points</th>
                    <th className="pb-3 font-medium w-6"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {activitiesList.slice(0, 5).map((act) => (
                    <tr key={act.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
                            {getActivityIcon(act.categoryId)}
                          </div>
                          <div>
                            <span className="font-semibold text-gray-800 block truncate max-w-[200px] sm:max-w-[240px]">
                              {act.activityName}
                            </span>
                            <span className="text-[10px] text-gray-400 block truncate">
                              {act.categoryName}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 text-gray-500 whitespace-nowrap">
                        {act.date}
                      </td>
                      <td className="py-3.5 text-gray-700 font-medium whitespace-nowrap">
                        {act.quantity}
                      </td>
                      <td className="py-3.5 whitespace-nowrap">
                        {getStatusBadge(act.status)}
                      </td>
                      <td className="py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-1 font-bold text-[#16A34A]">
                          <span>{act.points}</span>
                          {act.points !== '—' && <Leaf className="w-3.5 h-3.5 fill-[#16A34A]" />}
                        </div>
                      </td>
                      <td className="py-3.5 text-gray-400 text-right">
                        <button className="p-1 hover:text-gray-700 rounded-lg cursor-pointer">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Presentation Transparency Tag */}
            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2 text-[11px] text-gray-400">
              <Info className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
              <span>Sample presentation data for college project demonstration. Real submissions persist in your browser session.</span>
            </div>
          </div>

        </div>

        {/* Right Column: Dynamic Activity Logging Form Panel */}
        {activeFormCategory && (
          <div className="xl:col-span-5 2xl:col-span-4">
            <div className="sticky top-6">
              <ActivityFormPanel
                category={activeFormCategory}
                initialActivity={activeFormActivity}
                onClose={handleCloseForm}
                onBackToCategories={handleBackToCategoriesFromForm}
                onSubmitSuccess={handleActivitySubmitSuccess}
              />
            </div>
          </div>
        )}

      </div>

      {/* Step 1: Category Activity Selection Modal */}
      <AnimatePresence>
        {selectedCategoryForPicker && (
          <CategoryActivityPicker
            category={selectedCategoryForPicker}
            onClose={() => setSelectedCategoryForPicker(null)}
            onSelectActivity={handleSelectActivity}
          />
        )}
      </AnimatePresence>

      {/* View All Activities Modal */}
      <AnimatePresence>
        {showViewAllModal && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-3xl bg-white rounded-3xl p-6 sm:p-7 border border-[#E5E9E5] shadow-2xl max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4">
                <div>
                  <h3 className="text-xl font-bold text-[#0F392B] font-['Outfit']">
                    All Environmental Activities
                  </h3>
                  <span className="text-xs text-gray-500">
                    Comprehensive log of student actions and verification records
                  </span>
                </div>
                <button
                  onClick={() => setShowViewAllModal(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:text-gray-800 flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Status Filters */}
              <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1 text-xs">
                {['All', 'Approved', 'Pending', 'Flagged', 'Rejected'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setActiveFilterStatus(status)}
                    className={`px-3 py-1.5 rounded-full font-semibold transition-colors cursor-pointer ${
                      activeFilterStatus === status
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              {/* Scrollable List */}
              <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
                {filteredActivities.map((act) => (
                  <div key={act.id} className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
                        {getActivityIcon(act.categoryId)}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-800 block">
                          {act.activityName}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-0.5">
                          <span>{act.date}</span>
                          <span>•</span>
                          <span>{act.location || 'Campus'}</span>
                          <span>•</span>
                          <span className="font-medium text-gray-600">{act.quantity}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {getStatusBadge(act.status)}
                      <div className="flex items-center gap-1 font-bold text-[#16A34A] text-xs">
                        <span>{act.points}</span>
                        {act.points !== '—' && <Leaf className="w-3 h-3 fill-[#16A34A]" />}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
