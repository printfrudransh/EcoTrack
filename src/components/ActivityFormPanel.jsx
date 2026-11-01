import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  X,
  Calendar,
  MapPin,
  UploadCloud,
  Image as ImageIcon,
  Leaf,
  Check,
  AlertCircle,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { submitActivityApi } from '../services/activities';

export default function ActivityFormPanel({
  category,
  initialActivity,
  onClose,
  onBackToCategories,
  onSubmitSuccess,
  isDarkMode = false,
}) {
  const [selectedActivityName, setSelectedActivityName] = useState(
    initialActivity?.name || category?.activities?.[0]?.name || ''
  );
  const [date, setDate] = useState(() => {
    const d = new Date();
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  });
  const [location, setLocation] = useState('College Campus');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState(category?.defaultUnit || 'kg');
  const [statement, setStatement] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFileName, setPhotoFileName] = useState('');
  const isTransport = category?.id === 'sustainable-transport';
  const isWaste = category?.id === 'waste-recycling';
  const [wasteCategory, setWasteCategory] = useState(
    initialActivity?.wasteCategory || 'Plastic'
  );
  const [wasteActivityType, setWasteActivityType] = useState('Waste sent for recycling');
  const [baselineTransportMode, setBaselineTransportMode] = useState(() => {
    if (category?.id === 'sustainable-transport') {
      const actStr = (initialActivity?.name || category?.activities?.[0]?.name || '').toLowerCase();
      if (actStr.includes('cycle') || actStr.includes('walk') || actStr.includes('motor')) {
        return 'Petrol Car';
      }
    }
    return 'None';
  });
  const [validationError, setValidationError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedActivityObj = category?.activities?.find((a) => a.name === selectedActivityName) || category?.activities?.[0];

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setValidationError('File size exceeds 5MB limit.');
        return;
      }
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        setValidationError('Unsupported image format. Allowed formats: JPG, JPEG, PNG, WebP.');
        return;
      }
      setPhotoFile(file);
      setPhotoFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoPreview(reader.result);
        setValidationError('');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const numVal = parseFloat(quantity);
    if (isNaN(numVal) || numVal <= 0) {
      setValidationError('Please enter a valid positive quantity.');
      return;
    }

    if (!statement.trim()) {
      setValidationError('Please provide a brief activity statement.');
      return;
    }

    // Photo check if required (Tree planting requires evidence; Waste & Recycling evidence is optional)
    if (category.hasPhotoEvidence && category.photoRequired && !photoFile) {
      setValidationError('Photo evidence is required for this environmental category.');
      return;
    }

    setIsSubmitting(true);

    try {
      const activityNameToSubmit = isWaste
        ? `${wasteCategory} - ${wasteActivityType}`
        : selectedActivityName;

      const res = await submitActivityApi({
        categoryId: category.id,
        categoryName: category.title,
        activityName: activityNameToSubmit,
        wasteCategory: isWaste ? wasteCategory : null,
        wasteActivityType: isWaste ? wasteActivityType : null,
        statement: statement.trim(),
        quantity: String(quantity).trim(),
        unit: unit,
        date: date,
        location: location.trim(),
        baselineTransportMode: isTransport ? baselineTransportMode : null,
      }, photoFile);

      if (res.success && res.activity) {
        try {
          confetti({
            particleCount: 70,
            spread: 60,
            origin: { y: 0.7 },
            colors: ['#22C55E', '#16A34A', '#86EFAC'],
          });
        } catch (err) {}

        onSubmitSuccess(res.activity);
      } else {
        setValidationError(res.error || 'Failed to record activity on server.');
      }
    } catch (err) {
      setValidationError('A network error occurred while submitting. Please check your connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      className={`rounded-3xl p-6 lg:p-7 border shadow-[0_15px_40px_rgba(0,0,0,0.06)] relative flex flex-col justify-between font-['Plus_Jakarta_Sans',sans-serif] w-full transition-colors ${
        isDarkMode
          ? 'bg-[#122E23] border-[#1B4335] text-[#E2E8F0]'
          : 'bg-white border-[#E5E9E5] text-gray-800'
      }`}
    >
      <div>
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-[#1E4336]">
          <button
            type="button"
            onClick={onBackToCategories}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] hover:text-[#0F392B] dark:hover:text-[#4ADE80] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Categories</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-100 dark:bg-[#0D231C] text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Close form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Title & Icon Badge */}
        <div className="flex items-center gap-3.5 my-5">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center p-2 shadow-xs ${
            isDarkMode
              ? 'bg-[#0D231C] border border-[#1E4336]'
              : 'bg-[#EAF8EC] border border-[#C6EED0]'
          }`}>
            {category?.image ? (
              <img src={category.image} alt={category.title} className="w-full h-full object-contain" />
            ) : (
              <Leaf className="w-6 h-6 text-[#16A34A]" />
            )}
          </div>
          <div>
            <h2 className={`text-xl sm:text-2xl font-bold font-['Outfit'] tracking-tight ${
              isDarkMode ? 'text-white' : 'text-[#0F392B]'
            }`}>
              Log Activity
            </h2>
            <span className="text-xs text-[#16A34A] font-semibold block">
              {category?.title}
            </span>
          </div>
        </div>

        {/* Error Notification */}
        <AnimatePresence>
          {validationError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>{validationError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input Fields Form */}
        <form id="activity-log-form" onSubmit={handleSubmit} className="space-y-4">

          {/* Field: Activity Select or Waste Controls */}
          {isWaste ? (
            <div className="space-y-3.5">
              {/* Waste Category Selector */}
              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${
                  isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                }`}>
                  Waste Category *
                </label>
                <div className="relative">
                  <select
                    value={wasteCategory}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setWasteCategory(newCat);
                      setSelectedActivityName(newCat);
                    }}
                    className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border appearance-none outline-none transition-all pr-9 font-semibold ${
                      isDarkMode
                        ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                        : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                    }`}
                  >
                    <option value="Plastic">Plastic (Bottles, packaging, containers, polythene)</option>
                    <option value="Glass">Glass (Bottles, jars, intact glassware)</option>
                    <option value="Paper">Paper (Newspapers, cardboard cartons, office paper)</option>
                    <option value="Metal">Metal (Aluminium cans, tins, scrap metal)</option>
                    <option value="E-waste">E-waste (Electronics, cables, batteries, hardware)</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Activity Type Selector */}
              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${
                  isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                }`}>
                  Activity Type *
                </label>
                <div className="relative">
                  <select
                    value={wasteActivityType}
                    onChange={(e) => setWasteActivityType(e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border appearance-none outline-none transition-all pr-9 font-semibold ${
                      isDarkMode
                        ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                        : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                    }`}
                  >
                    <option value="Waste collected">Waste collected (Gathered from campus grounds or bins)</option>
                    <option value="Waste segregated">Waste segregated (Sorted into clean material streams)</option>
                    <option value="Waste sent for recycling">Waste sent for recycling (Dispatched to certified recycler)</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className={`block text-xs font-semibold mb-1.5 ${
                isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
              }`}>
                Activity
              </label>
              <div className="relative">
                <select
                  value={selectedActivityName}
                  onChange={(e) => {
                    const newName = e.target.value;
                    setSelectedActivityName(newName);
                    if (isTransport) {
                      const lower = newName.toLowerCase();
                      if (lower.includes('cycle') || lower.includes('walk') || lower.includes('motor')) {
                        if (baselineTransportMode === 'None') setBaselineTransportMode('Petrol Car');
                      } else {
                        setBaselineTransportMode('None');
                      }
                    }
                  }}
                  className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border appearance-none outline-none transition-all pr-9 font-medium ${
                    isDarkMode
                      ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                      : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                  }`}
                >
                  {category?.activities?.map((act) => (
                    <option key={act.id} value={act.name}>
                      {act.name} (+{act.points} pts)
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          )}

          {/* Field: Date */}
          <div>
            <label className={`block text-xs font-semibold mb-1.5 ${
              isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}>
              Date
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Calendar className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all ${
                  isDarkMode
                    ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                    : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                }`}
                placeholder="26 Oct 2026"
                required
              />
            </div>
          </div>

          {/* Field: Location */}
          <div>
            <label className={`block text-xs font-semibold mb-1.5 ${
              isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}>
              Location
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <MapPin className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={`w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all ${
                  isDarkMode
                    ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                    : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                }`}
                placeholder="College Campus"
                required
              />
            </div>
          </div>

          {/* Field: Quantity & Unit */}
          <div>
            <label className={`block text-xs font-semibold mb-1.5 ${
              isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
            }`}>
              {category?.quantityLabel || 'Quantity'}
            </label>
            <div className="grid grid-cols-12 gap-2">
              <input
                type="number"
                min="0.1"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={`col-span-7 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all font-semibold ${
                  isDarkMode
                    ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                    : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                }`}
                placeholder="1"
                required
              />
              <div className="col-span-5 relative">
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className={`w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border appearance-none outline-none transition-all pr-7 font-medium ${
                    isDarkMode
                      ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] focus:border-[#22C55E]'
                      : 'bg-white border-gray-200 text-gray-800 focus:border-[#16A34A]'
                  }`}
                >
                  {category?.unitOptions?.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Field: Baseline Transport Mode (Sustainable Transport Only) */}
          {isTransport && (
            <div className={`p-3.5 rounded-2xl border transition-colors ${
              isDarkMode ? 'bg-[#0D231C]/70 border-[#1E4336]' : 'bg-[#F0F9FF] border-[#BAE6FD]'
            }`}>
              <label className={`block text-xs font-bold mb-1 ${
                isDarkMode ? 'text-[#38BDF8]' : 'text-[#0369A1]'
              }`}>
                Alternative Vehicle Replaced (Baseline Mode)
              </label>
              <div className="relative mb-2">
                <select
                  value={baselineTransportMode}
                  onChange={(e) => setBaselineTransportMode(e.target.value)}
                  className={`w-full px-3 py-2 text-xs sm:text-sm rounded-xl border appearance-none outline-none transition-all pr-7 font-medium ${
                    isDarkMode
                      ? 'bg-[#122E23] border-[#1E4336] text-[#E2E8F0] focus:border-[#38BDF8]'
                      : 'bg-white border-[#BAE6FD] text-gray-800 focus:border-[#0284C7]'
                  }`}
                >
                  <option value="Petrol Car">Petrol car</option>
                  <option value="Petrol Two-Wheeler">Petrol two-wheeler</option>
                  <option value="Public Transport">Public transport</option>
                  <option value="Other">Other</option>
                  <option value="Not applicable / Not sure">Not applicable / Not sure</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <p className={`text-[10px] leading-relaxed ${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
                <span className="font-semibold">How is this calculated? </span>
                Estimated CO₂ avoided is calculated by comparing your sustainable journey with the emissions of an alternative petrol vehicle journey. The result uses an approximate emission factor and should be treated as an estimate, not an exact measurement.
              </p>
            </div>
          )}

          {/* Field: Activity Statement */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`block text-xs font-semibold ${
                isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
              }`}>
                {isWaste ? 'Description of waste collected, segregated, or recycled *' : 'Activity statement *'}
              </label>
              <span className={`text-[11px] ${
                statement.length > 180 ? 'text-amber-500 font-bold' : 'text-gray-400'
              }`}>
                {statement.length}/200
              </span>
            </div>
            <textarea
              value={statement}
              onChange={(e) => setStatement(e.target.value.slice(0, 200))}
              placeholder={isWaste ? 'Describe the waste items, segregation method, or recycling destination...' : 'Briefly describe what you did, where you contributed, and any other details...'}
              rows={3}
              className={`w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border outline-none transition-all resize-none ${
                isDarkMode
                  ? 'bg-[#0D231C] border-[#1E4336] text-[#E2E8F0] placeholder:text-gray-500 focus:border-[#22C55E]'
                  : 'bg-white border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A]'
              }`}
              required
            />
          </div>

          {/* Field: Photo Evidence (Conditional per Category) */}
          {category?.hasPhotoEvidence && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`block text-xs font-semibold ${
                  isDarkMode ? 'text-[#CBD5E1]' : 'text-[#334155]'
                }`}>
                  Photo evidence
                </label>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    category.photoRequired
                      ? isDarkMode ? 'bg-[#153A2A] text-[#4ADE80]' : 'bg-[#EAF8EC] text-[#16A34A]'
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {category.photoRequired ? 'Required' : 'Optional'}
                  </span>
                  <span className="text-[11px] text-gray-400">JPG, PNG up to 5MB</span>
                </div>
              </div>

              {photoPreview ? (
                <div className={`relative rounded-2xl border p-2.5 flex items-center justify-between ${
                  isDarkMode ? 'bg-[#0D231C] border-[#1E4336]' : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex items-center gap-3 overflow-hidden">
                    <img src={photoPreview} alt="Evidence" className="w-12 h-12 rounded-xl object-cover flex-shrink-0" />
                    <span className={`text-xs font-medium truncate ${
                      isDarkMode ? 'text-[#E2E8F0]' : 'text-gray-700'
                    }`}>
                      {photoFileName || 'Attached photo'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setPhotoPreview(null); setPhotoFileName(''); setPhotoFile(null); }}
                    className="p-1 rounded-lg text-gray-400 hover:text-red-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className={`border-2 border-dashed rounded-2xl p-3.5 text-center transition-colors ${
                  isDarkMode
                    ? 'border-[#1E4336] hover:border-[#22C55E] bg-[#0D231C]/60'
                    : 'border-gray-200 hover:border-[#16A34A] bg-gray-50/60'
                }`}>
                  <input
                    type="file"
                    id="form-photo-input"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <label htmlFor="form-photo-input" className="flex items-center justify-between cursor-pointer">
                    <div className="flex items-center gap-2.5 text-left">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isDarkMode ? 'bg-[#153A2A] text-[#4ADE80]' : 'bg-[#EAF8EC] text-[#16A34A]'
                      }`}>
                        <ImageIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <span className={`text-xs font-semibold block ${
                          isDarkMode ? 'text-white' : 'text-gray-700'
                        }`}>
                          Upload a photo
                        </span>
                        <span className="text-[10px] text-gray-400 block">
                          Planting, location or event
                        </span>
                      </div>
                    </div>
                    <span className={`text-xs font-semibold px-3 py-1 rounded-xl border ${
                      isDarkMode ? 'bg-[#122E23] border-[#1E4336] text-[#4ADE80]' : 'bg-white border-gray-200 text-gray-700'
                    }`}>
                      Choose File
                    </span>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-3 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 py-2.5 px-4 rounded-xl border font-semibold text-xs transition-colors cursor-pointer ${
                isDarkMode
                  ? 'border-[#1E4336] text-[#CBD5E1] hover:bg-[#0D231C]'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:from-[#15803D] hover:to-[#166534] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Leaf className="w-3.5 h-3.5 fill-white" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Activity'}</span>
            </button>
          </div>

        </form>
      </div>
    </motion.div>
  );
}
