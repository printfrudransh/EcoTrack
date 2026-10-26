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

export default function ActivityFormPanel({
  category,
  initialActivity,
  onClose,
  onBackToCategories,
  onSubmitSuccess,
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
  const [unit, setUnit] = useState(category?.defaultUnit || 'items');
  const [statement, setStatement] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFileName, setPhotoFileName] = useState('');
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
      setPhotoFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoPreview(reader.result);
        setValidationError('');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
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

    // Photo check if required
    if (category?.hasPhotoEvidence && category?.photoRequired && !photoPreview) {
      setValidationError('Photo evidence is required for this environmental category.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);

      // Trigger celebration confetti
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#22C55E', '#16A34A', '#86EFAC', '#A5FF8B'],
        });
      } catch (err) {}

      const newRecord = {
        id: `act-${Date.now()}`,
        activityName: selectedActivityName,
        categoryName: category?.title,
        categoryId: category?.id,
        date: date,
        quantity: `${quantity} ${unit}`,
        status: 'Approved',
        points: `+${selectedActivityObj?.points || 50}`,
        location: location,
        statement: statement.trim(),
        hasPhoto: !!photoPreview,
        photoUrl: photoPreview,
        isSample: false,
      };

      onSubmitSuccess?.(newRecord);
    }, 400);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      className="bg-white rounded-3xl p-6 lg:p-7 border border-[#E5E9E5] shadow-[0_15px_40px_rgba(0,0,0,0.06)] relative flex flex-col justify-between font-['Plus_Jakarta_Sans',sans-serif] w-full"
    >
      <div>
        {/* Top Navigation Row */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <button
            type="button"
            onClick={onBackToCategories}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] hover:text-[#0F392B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Categories</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 hover:text-gray-900 hover:bg-gray-200 transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Close form"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Title & Icon Badge */}
        <div className="flex items-center gap-3.5 my-5">
          <div className="w-12 h-12 rounded-2xl bg-[#EAF8EC] border border-[#C6EED0] flex items-center justify-center p-2 shadow-xs">
            {category?.image ? (
              <img src={category.image} alt={category.title} className="w-full h-full object-contain" />
            ) : (
              <Leaf className="w-6 h-6 text-[#16A34A]" />
            )}
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F392B] font-['Outfit'] tracking-tight">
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
              className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>{validationError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input Fields Form */}
        <form id="activity-log-form" onSubmit={handleSubmit} className="space-y-4">
          
          {/* Field: Activity Select */}
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              Activity
            </label>
            <div className="relative">
              <select
                value={selectedActivityName}
                onChange={(e) => setSelectedActivityName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 bg-white text-gray-800 appearance-none focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 outline-none transition-all pr-9 font-medium"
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

          {/* Field: Date */}
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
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
                className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 text-gray-800 focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 outline-none transition-all"
                placeholder="26 Oct 2026"
                required
              />
            </div>
          </div>

          {/* Field: Location */}
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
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
                className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 text-gray-800 focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 outline-none transition-all"
                placeholder="College Campus"
                required
              />
            </div>
          </div>

          {/* Field: Quantity & Unit */}
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              {category?.quantityLabel || 'Quantity'}
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min="0.1"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-1/2 px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 text-gray-800 focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 outline-none transition-all"
                placeholder="1"
                required
              />
              <div className="relative w-1/2">
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 bg-white text-gray-800 appearance-none focus:border-[#16A34A] outline-none pr-7 truncate font-medium"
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

          {/* Field: Activity Statement */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#334155]">
                Activity statement
              </label>
              <span className="text-[10px] text-gray-400 font-mono">
                {statement.length}/200
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={200}
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder="Briefly describe what you did, where you planted, and any other details..."
              className="w-full p-3 text-xs sm:text-sm rounded-xl border border-gray-200 text-gray-800 focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 outline-none transition-all resize-none placeholder:text-gray-400"
              required
            />
          </div>

          {/* Field: Photo Evidence (ONLY for categories where allowed!) */}
          {category?.hasPhotoEvidence && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-[#334155]">
                    Photo evidence
                  </label>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    category.photoRequired 
                      ? 'bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0]' 
                      : 'bg-gray-100 text-gray-500'
                  }`}>
                    {category.photoRequired ? 'Required' : 'Optional'}
                  </span>
                </div>
                <span className="text-[10px] text-gray-400">JPG, PNG up to 5MB</span>
              </div>

              {photoPreview ? (
                <div className="relative rounded-2xl overflow-hidden border border-[#C6EED0] bg-[#F8FAF7] p-2 flex items-center gap-3">
                  <img src={photoPreview} alt="Preview" className="w-14 h-14 rounded-xl object-cover" />
                  <div className="flex-1 truncate">
                    <span className="text-xs font-semibold text-gray-800 block truncate">
                      {photoFileName || 'Uploaded evidence photo'}
                    </span>
                    <span className="text-[10px] text-[#16A34A] flex items-center gap-1 mt-0.5">
                      <Check className="w-3 h-3" /> Image attached
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoPreview(null);
                      setPhotoFileName('');
                    }}
                    className="p-1 rounded-lg text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="border-2 border-dashed border-gray-200 hover:border-[#16A34A] rounded-2xl p-3 sm:p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors bg-gray-50/50 hover:bg-[#F0FDF4]/30">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-500 shadow-2xs">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-gray-800 block">
                        Upload a photo
                      </span>
                      <span className="text-[10px] text-gray-500">
                        Planting, location or event
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-gray-200 bg-white text-gray-700 shadow-2xs">
                    Choose File
                  </span>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          )}

        </form>
      </div>

      {/* Bottom Action Buttons */}
      <div className="pt-4 border-t border-gray-100 flex items-center gap-3 mt-4">
        <button
          type="button"
          onClick={onClose}
          className="w-1/3 py-2.5 px-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-semibold text-xs sm:text-sm transition-colors text-center cursor-pointer"
        >
          Cancel
        </button>

        <button
          type="submit"
          form="activity-log-form"
          disabled={isSubmitting}
          className="w-2/3 py-2.5 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-xs sm:text-sm transition-all shadow-[0_4px_12px_rgba(22,163,74,0.3)] hover:shadow-[0_6px_16px_rgba(22,163,74,0.4)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
        >
          {isSubmitting ? (
            <span>Logging...</span>
          ) : (
            <>
              <Leaf className="w-4 h-4 fill-white" />
              <span>Submit Activity</span>
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
