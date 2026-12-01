import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Lock, Mail, Eye, EyeOff, ArrowRight, AlertCircle, ArrowLeft } from 'lucide-react';
import { loginUser } from '../services/auth';

export default function AdminLoginPage({
  onLoginSuccess,
  onNavigateToHome,
  onNavigateToStudentLogin,
  isDarkMode = false,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please provide administrator email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await loginUser(email, password);
      setIsLoading(false);

      if (res.success) {
        if (res.user?.role !== 'admin') {
          setError('Access Denied: This account does not possess institutional administrator privileges.');
          return;
        }
        onLoginSuccess?.(res.user);
      } else {
        setError(res.error || 'Invalid administrator credentials.');
      }
    } catch (err) {
      setIsLoading(false);
      setError('Cannot connect to institutional authentication server. Please check your network.');
    }
  };

  return (
    <div className={`min-h-screen w-full relative overflow-hidden flex flex-col justify-between font-['Plus_Jakarta_Sans',sans-serif] ${
      isDarkMode ? 'bg-[#061611] text-[#E2E8F0]' : 'bg-[#F8FAF7] text-[#1E293B]'
    }`}>
      {/* Background Subtle Accents */}
      <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-gradient-to-bl from-[#1E3A8A]/15 via-[#0D9488]/15 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#166534]/15 via-[#0F766E]/15 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Header */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0F766E] to-[#1E3A8A] flex items-center justify-center text-white shadow-[0_4px_12px_rgba(15,118,110,0.35)]">
            <Shield className="w-5 h-5 fill-white/20" />
          </div>
          <div>
            <span className="text-2xl font-bold tracking-tight font-['Outfit'] block leading-none">
              EcoTrack
            </span>
            <span className="text-[10px] tracking-wider text-[#0D9488] font-bold uppercase">
              Administrator & Faculty Portal
            </span>
          </div>
        </div>

        {onNavigateToHome && (
          <button
            onClick={onNavigateToHome}
            className={`text-xs sm:text-sm font-medium px-4 py-2 rounded-full border transition-colors cursor-pointer shadow-xs flex items-center gap-1.5 ${
              isDarkMode
                ? 'border-[#1E4336] text-[#5EEAD4] hover:bg-[#122E23]'
                : 'border-emerald-600/30 text-emerald-800 hover:border-emerald-700 bg-white/90'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go to Homepage</span>
          </button>
        )}
      </header>

      {/* Form Container */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={`w-full max-w-[440px] rounded-3xl p-7 sm:p-9 border shadow-xl ${
            isDarkMode
              ? 'bg-[#0B231B] border-[#1E4336] shadow-black/40'
              : 'bg-white border-[#E2E8F0] shadow-[0_15px_45px_rgba(15,118,110,0.08)]'
          }`}
        >
          {/* Header Title & Badge */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <Shield className="w-3.5 h-3.5" />
              <span>Campus Governance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-['Outfit'] tracking-tight">
              Administrator Sign In
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1.5">
              Secure access for faculty leads and sustainability officers
            </p>
          </div>

          {/* Error Notice */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-5 overflow-hidden"
              >
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="leading-snug">{error}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                Administrator Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ecotrack.demo"
                  className={`w-full pl-10 pr-4 py-3 rounded-xl text-sm border focus:outline-none transition-all ${
                    isDarkMode
                      ? 'bg-[#071B15] border-[#1E4336] focus:border-[#5EEAD4] text-white placeholder-gray-500'
                      : 'bg-[#F8FAF7] border-gray-200 focus:border-emerald-600 focus:bg-white text-gray-900 placeholder-gray-400'
                  }`}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                Master Security Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full pl-10 pr-11 py-3 rounded-xl text-sm border focus:outline-none transition-all ${
                    isDarkMode
                      ? 'bg-[#071B15] border-[#1E4336] focus:border-[#5EEAD4] text-white placeholder-gray-500'
                      : 'bg-[#F8FAF7] border-gray-200 focus:border-emerald-600 focus:bg-white text-gray-900 placeholder-gray-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#166534] hover:from-[#115E59] hover:to-[#14532D] text-white font-semibold text-sm tracking-wide shadow-lg shadow-teal-900/20 hover:shadow-teal-900/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Authenticate Administrator</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Navigation */}
          <div className="mt-6 pt-5 border-t border-gray-200 dark:border-[#1E4336] text-center flex flex-col gap-2 text-xs text-gray-500 dark:text-gray-400">
            <div>
              <span>Are you a student or participant? </span>
              <button
                type="button"
                onClick={onNavigateToStudentLogin}
                className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
              >
                Sign in to Student Portal
              </button>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-4 text-center text-xs text-gray-400 dark:text-gray-500 z-10">
        EcoTrack Institutional Governance & Environmental Compliance Platform
      </footer>
    </div>
  );
}
