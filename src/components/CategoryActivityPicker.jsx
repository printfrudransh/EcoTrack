import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

export default function CategoryActivityPicker({
  category,
  onClose,
  onSelectActivity,
}) {
  if (!category) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="w-full max-w-xl bg-white rounded-3xl p-6 sm:p-7 border border-[#E5E9E5] shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl ${category.bgClass} border ${category.borderClass} flex items-center justify-center p-2`}>
              <img src={category.image} alt={category.title} className="w-full h-full object-contain" />
            </div>
            <div>
              <span className={`text-[11px] font-bold uppercase tracking-wider ${category.textColor}`}>
                Step 1 of 2: Select Activity
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[#0F392B] font-['Outfit']">
                {category.title}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 text-gray-500 hover:text-gray-850 hover:bg-gray-200 transition-colors flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Instructions */}
        <p className="text-xs sm:text-sm text-gray-600 mt-4 mb-4">
          Choose a specific activity below to open the logging form and record your contribution:
        </p>

        {/* 5 Specific Activities List */}
        <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
          {category.activities.map((act, idx) => (
            <motion.button
              key={act.id}
              onClick={() => onSelectActivity(act)}
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.99 }}
              className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 group cursor-pointer ${category.bgClass} ${category.borderClass} ${category.cardBorderHover} hover:shadow-xs`}
            >
              <div className="flex items-start gap-3">
                <span className={`w-6 h-6 rounded-full bg-white border ${category.borderClass} ${category.textColor} font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5`}>
                  {idx + 1}
                </span>
                <div>
                  <span className="text-sm font-bold text-gray-800 block group-hover:text-[#0F392B]">
                    {act.name}
                  </span>
                  <span className="text-[11px] text-gray-500 mt-0.5 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#16A34A]" />
                    Awards +{act.points} Eco Points on approval
                  </span>
                </div>
              </div>

              <div className={`w-8 h-8 rounded-full ${category.arrowBg} text-white flex items-center justify-center flex-shrink-0 shadow-xs group-hover:scale-105 transition-transform`}>
                <ArrowRight className="w-4 h-4" />
              </div>
            </motion.button>
          ))}
        </div>

        {/* Footer controls */}
        <div className="mt-5 pt-3.5 border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs text-gray-400">
            5 activities available in this category
          </span>
          <button
            onClick={onClose}
            className="text-xs font-semibold text-gray-500 hover:text-gray-800 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
}
