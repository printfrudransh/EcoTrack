import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Leaf, Lock, Mail, Eye, EyeOff, ArrowRight, AlertCircle, Sparkles } from 'lucide-react';
import { DEMO_ADMIN, loginUser } from '../services/auth';

export default function LoginPage({ onLoginSuccess, onNavigateToHome, onNavigateToRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFillDemo = () => {
    setEmail(DEMO_ADMIN.email);
    setPassword(DEMO_ADMIN.password);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please provide both email and password.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await loginUser(email, password);
      setIsLoading(false);
      if (res.success) {
        onLoginSuccess?.(res.user);
      } else {
        setError(res.error || 'Invalid credentials.');
      }
    } catch (err) {
      setIsLoading(false);
      setError('An error occurred while connecting to the server. Please try again.');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAF7] text-[#1E293B] relative overflow-hidden flex flex-col justify-between selection:bg-[#54F0AE] selection:text-[#031B14] font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Background Soft Green Atmospheric Accents */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-bl from-[#C6EED0]/40 via-[#EAF8EC]/20 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-[450px] h-[450px] bg-gradient-to-tr from-[#C3E1FA]/30 via-[#E9F4FE]/20 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Decorative Minimal Leaf Floating Accents */}
      <div className="absolute top-10 left-8 pointer-events-none opacity-40">
        <Leaf className="w-8 h-8 text-[#16A34A] -rotate-12" />
      </div>
      <div className="absolute top-24 right-12 pointer-events-none opacity-30">
        <Leaf className="w-10 h-10 text-[#34D399] rotate-45" />
      </div>
      <div className="absolute bottom-16 right-20 pointer-events-none opacity-25 hidden sm:block">
        <Leaf className="w-9 h-9 text-[#15803D] rotate-12" />
      </div>

      {/* Top Header / Public Website Link */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#15803D] flex items-center justify-center text-white shadow-[0_4px_12px_rgba(34,197,94,0.35)]">
            <Leaf className="w-5 h-5 fill-white" />
          </div>
          <div>
            <span className="text-2xl font-bold tracking-tight text-[#0F392B] font-['Outfit'] block leading-none">
              EcoTrack
            </span>
            <span className="text-[10px] tracking-wider text-[#16A34A] font-semibold uppercase">
              Action & Impact Platform
            </span>
          </div>
        </div>

        {onNavigateToHome && (
          <button
            onClick={onNavigateToHome}
            className="text-xs sm:text-sm font-medium text-[#16A34A] hover:text-[#0F392B] px-3.5 py-1.5 rounded-full border border-[#16A34A]/30 hover:border-[#16A34A] transition-colors bg-white/80 backdrop-blur-sm cursor-pointer shadow-sm"
          >
            ← Explore Public Website
          </button>
        )}
      </header>

      {/* Main Login Form Card */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-[440px] bg-white rounded-3xl p-7 sm:p-9 shadow-[0_15px_45px_rgba(22,163,74,0.08),0_4px_16px_rgba(0,0,0,0.04)] border border-[#E2E8F0]"
        >
          {/* Brand & Title */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0] mb-3.5 shadow-sm">
              <Leaf className="w-7 h-7 fill-[#16A34A]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F392B] font-['Outfit'] tracking-tight">
              Sign In to EcoTrack
            </h1>
            <p className="text-[#64748B] text-xs sm:text-sm mt-1">
              Access the campus activity dashboard & sustainability portal.
            </p>
          </div>

          {/* Teacher Presentation Demo Credentials Banner */}
          <div className="mb-6 p-3.5 rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] relative overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-[#16A34A] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-[11px] font-bold text-[#15803D] uppercase tracking-wider block">
                    College Presentation Demo Account
                  </span>
                  <div className="text-xs text-[#166534] mt-0.5 font-mono">
                    <span>Email: </span><strong className="select-all">admin@ecotrack.demo</strong><br />
                    <span>Password: </span><strong className="select-all">6769</strong>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#16A34A] text-white hover:bg-[#15803D] transition-colors flex-shrink-0 shadow-sm cursor-pointer"
                title="Autofill demo credentials for quick presentation"
              >
                Autofill
              </button>
            </div>
          </div>

          {/* Error Message */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5 uppercase tracking-wide">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ecotrack.demo"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-gray-200 focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 outline-none transition-all text-gray-800 placeholder:text-gray-400 bg-gray-50/50 focus:bg-white"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••"
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-gray-200 focus:border-[#16A34A] focus:ring-2 focus:ring-[#16A34A]/20 outline-none transition-all text-gray-800 placeholder:text-gray-400 bg-gray-50/50 focus:bg-white"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3 px-4 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:from-[#15803D] hover:to-[#0F392B] shadow-[0_4px_14px_rgba(22,163,74,0.35)] hover:shadow-[0_6px_20px_rgba(22,163,74,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {isLoading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Register Option */}
          <div className="mt-4 text-center">
            <p className="text-xs text-[#64748B]">
              Don't have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  if (onNavigateToRegister) {
                    onNavigateToRegister();
                  } else {
                    window.location.hash = 'register';
                  }
                }}
                className="font-bold text-[#16A34A] hover:text-[#15803D] hover:underline cursor-pointer transition-colors"
              >
                Register
              </button>
            </p>
          </div>

          {/* Academic Transparency Note */}
          <div className="mt-6 pt-4 border-t border-gray-100 text-center">
            <span className="text-[11px] text-gray-400 leading-tight block">
              Frontend-only demonstration flow for college evaluation. Real deployment connects to secure API with hashed credentials.
            </span>
          </div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-4 text-center text-xs text-gray-400 z-10">
        EcoTrack Environmental Action Platform &copy; 2026. All rights reserved.
      </footer>
    </div>
  );
}
