import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Leaf,
  Lock,
  Mail,
  User,
  GraduationCap,
  Building2,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { registerUser } from '../services/auth';

/**
 * RegisterPage Component (Phase 1)
 *
 * Separate, independent registration page adhering to EcoTrack's
 * green nature-inspired visual identity, consistent with the original Login page.
 */
export default function RegisterPage({
  onNavigateToLogin,
  onNavigateToHome,
  isDarkMode = false,
}) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    college: '',
    department: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Password strength calculation
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-gray-200' };
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (pwd.length >= 12) score += 1;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500', width: 'w-1/4' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500', width: 'w-2/4' };
    if (score <= 4) return { score: 3, label: 'Good', color: 'bg-emerald-500', width: 'w-3/4' };
    return { score: 4, label: 'Strong', color: 'bg-green-600', width: 'w-full' };
  };

  const passwordStrength = getPasswordStrength(formData.password);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
    if (generalError) setGeneralError('');
  };

  const validateFrontend = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full Name is required.';
    } else if (formData.fullName.trim().length > 100) {
      newErrors.fullName = 'Full Name must be less than 100 characters.';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email Address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!formData.college.trim()) {
      newErrors.college = 'College / Institution is required.';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required.';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long.';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password.';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');

    if (!validateFrontend()) return;

    setIsLoading(true);

    try {
      const res = await registerUser(formData);
      setIsLoading(false);

      if (res.success) {
        setIsSuccess(true);
      } else {
        if (res.field) {
          setErrors((prev) => ({ ...prev, [res.field]: res.error }));
        } else {
          setGeneralError(res.error || 'Registration failed. Please try again.');
        }
      }
    } catch (err) {
      setIsLoading(false);
      setGeneralError('Cannot connect to authentication server. Please ensure the backend is running.');
    }
  };

  return (
    <div
      className={`min-h-screen w-full relative overflow-hidden flex flex-col justify-between selection:bg-[#54F0AE] selection:text-[#031B14] font-['Plus_Jakarta_Sans',sans-serif] transition-colors duration-200 ${
        isDarkMode ? 'bg-[#0A1B14] text-[#E2E8F0]' : 'bg-[#F8FAF7] text-[#1E293B]'
      }`}
    >
      {/* Background Soft Green Atmospheric Accents */}
      <div className="absolute top-0 right-0 w-[550px] h-[550px] bg-gradient-to-bl from-[#C6EED0]/40 via-[#EAF8EC]/20 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-tr from-[#C3E1FA]/30 via-[#E9F4FE]/20 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Decorative Minimal Leaf Floating Accents */}
      <div className="absolute top-12 left-10 pointer-events-none opacity-40">
        <Leaf className="w-8 h-8 text-[#16A34A] -rotate-12" />
      </div>
      <div className="absolute top-28 right-16 pointer-events-none opacity-30">
        <Leaf className="w-10 h-10 text-[#34D399] rotate-45" />
      </div>
      <div className="absolute bottom-20 right-24 pointer-events-none opacity-25 hidden sm:block">
        <Leaf className="w-9 h-9 text-[#15803D] rotate-12" />
      </div>

      {/* Top Header / Public Navigation */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#22C55E] to-[#15803D] flex items-center justify-center text-white shadow-[0_4px_12px_rgba(34,197,94,0.35)]">
            <Leaf className="w-5 h-5 fill-white" />
          </div>
          <div>
            <span
              className={`text-2xl font-bold tracking-tight font-['Outfit'] block leading-none ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}
            >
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
            title="Go to Homepage"
            className={`text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-full border transition-colors cursor-pointer shadow-xs ${
              isDarkMode
                ? 'border-[#1E4336] text-[#4ADE80] hover:bg-[#122E23]'
                : 'border-[#16A34A]/30 text-[#16A34A] hover:border-[#16A34A] bg-white/80 backdrop-blur-sm'
            }`}
          >
            ← Go to Homepage
          </button>
        )}
      </header>

      {/* Main Registration Card */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={`w-full max-w-[500px] rounded-3xl p-7 sm:p-9 shadow-[0_15px_45px_rgba(22,163,74,0.08),0_4px_16px_rgba(0,0,0,0.04)] border transition-colors ${
            isDarkMode
              ? 'bg-[#0D241B] border-[#183B2E] shadow-[0_15px_40px_rgba(0,0,0,0.6)]'
              : 'bg-white border-[#E2E8F0]'
          }`}
        >
          {/* Brand & Heading */}
          <div className="text-center mb-6">
            <div
              className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3.5 shadow-xs border ${
                isDarkMode
                  ? 'bg-[#122E23] border-[#1E4336] text-[#4ADE80]'
                  : 'bg-[#EAF8EC] border-[#C6EED0] text-[#16A34A]'
              }`}
            >
              <Leaf className="w-7 h-7 fill-current" />
            </div>
            <h1
              className={`text-2xl sm:text-3xl font-extrabold font-['Outfit'] tracking-tight ${
                isDarkMode ? 'text-white' : 'text-[#0F392B]'
              }`}
            >
              Create Your EcoTrack Account
            </h1>
            <p className="text-[#64748B] dark:text-[#94A3B8] text-xs sm:text-sm mt-1.5 max-w-sm mx-auto">
              Join your campus community and start making a positive environmental impact.
            </p>
          </div>

          {/* Condition: Success State */}
          {isSuccess ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="w-16 h-16 rounded-full bg-[#EAF8EC] dark:bg-[#122E23] text-[#16A34A] dark:text-[#4ADE80] border border-[#86EFAC] dark:border-[#1E4336] flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h2
                className={`text-xl font-bold font-['Outfit'] mb-2 ${
                  isDarkMode ? 'text-white' : 'text-[#0F392B]'
                }`}
              >
                Account Created Successfully! 🌱
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">
                Welcome to EcoTrack! Your student account has been registered in our database. You can now log in using your email address and password.
              </p>
              <button
                type="button"
                onClick={onNavigateToLogin}
                className="w-full py-3 px-4 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:from-[#15803D] hover:to-[#0F392B] shadow-[0_4px_14px_rgba(22,163,74,0.35)] hover:shadow-[0_6px_20px_rgba(22,163,74,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          ) : (
            /* Condition: Registration Form */
            <>
              {/* General Error Alert */}
              <AnimatePresence>
                {generalError && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/40 text-red-700 dark:text-red-300 text-xs flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span>{generalError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* 1. Full Name */}
                <div>
                  <label
                    htmlFor="fullName"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#334155] dark:text-[#CBD5E1] mb-1.5"
                  >
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => handleChange('fullName', e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border outline-none transition-all ${
                        errors.fullName
                          ? 'border-red-400 bg-red-50/30 text-red-900'
                          : isDarkMode
                            ? 'bg-[#122E23] border-[#1E4336] text-white placeholder:text-gray-500 focus:border-[#22C55E]'
                            : 'bg-gray-50/50 border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A] focus:bg-white'
                      }`}
                    />
                  </div>
                  {errors.fullName && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      <span>{errors.fullName}</span>
                    </p>
                  )}
                </div>

                {/* 2. Email Address */}
                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#334155] dark:text-[#CBD5E1] mb-1.5"
                  >
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="student@campus.edu"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border outline-none transition-all ${
                        errors.email
                          ? 'border-red-400 bg-red-50/30 text-red-900'
                          : isDarkMode
                            ? 'bg-[#122E23] border-[#1E4336] text-white placeholder:text-gray-500 focus:border-[#22C55E]'
                            : 'bg-gray-50/50 border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A] focus:bg-white'
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                {/* 3. College / Institution */}
                <div>
                  <label
                    htmlFor="college"
                    className="block text-xs font-semibold uppercase tracking-wide text-[#334155] dark:text-[#CBD5E1] mb-1.5"
                  >
                    College / Institution <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <input
                      id="college"
                      type="text"
                      value={formData.college}
                      onChange={(e) => handleChange('college', e.target.value)}
                      placeholder="e.g. BMS College of Engineering"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border outline-none transition-all ${
                        errors.college
                          ? 'border-red-400 bg-red-50/30 text-red-900'
                          : isDarkMode
                            ? 'bg-[#122E23] border-[#1E4336] text-white placeholder:text-gray-500 focus:border-[#22C55E]'
                            : 'bg-gray-50/50 border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A] focus:bg-white'
                      }`}
                    />
                  </div>
                  {errors.college && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      <span>{errors.college}</span>
                    </p>
                  )}
                </div>

                {/* 4. Department (Optional) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="department"
                      className="block text-xs font-semibold uppercase tracking-wide text-[#334155] dark:text-[#CBD5E1]"
                    >
                      Department
                    </label>
                    <span className="text-[10px] text-gray-400 uppercase">Optional</span>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <input
                      id="department"
                      type="text"
                      value={formData.department}
                      onChange={(e) => handleChange('department', e.target.value)}
                      placeholder="e.g. Environmental Science / Computer Science"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border outline-none transition-all ${
                        isDarkMode
                          ? 'bg-[#122E23] border-[#1E4336] text-white placeholder:text-gray-500 focus:border-[#22C55E]'
                          : 'bg-gray-50/50 border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A] focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* 5. Password & Confirm Password Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Password */}
                  <div>
                    <label
                      htmlFor="password"
                      className="block text-xs font-semibold uppercase tracking-wide text-[#334155] dark:text-[#CBD5E1] mb-1.5"
                    >
                      Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={formData.password}
                        onChange={(e) => handleChange('password', e.target.value)}
                        placeholder="••••••••"
                        className={`w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border outline-none transition-all ${
                          errors.password
                            ? 'border-red-400 bg-red-50/30 text-red-900'
                            : isDarkMode
                              ? 'bg-[#122E23] border-[#1E4336] text-white placeholder:text-gray-500 focus:border-[#22C55E]'
                              : 'bg-gray-50/50 border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A] focus:bg-white'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="block text-xs font-semibold uppercase tracking-wide text-[#334155] dark:text-[#CBD5E1] mb-1.5"
                    >
                      Confirm Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={formData.confirmPassword}
                        onChange={(e) => handleChange('confirmPassword', e.target.value)}
                        placeholder="••••••••"
                        className={`w-full pl-9 pr-9 py-2.5 text-sm rounded-xl border outline-none transition-all ${
                          errors.confirmPassword
                            ? 'border-red-400 bg-red-50/30 text-red-900'
                            : isDarkMode
                              ? 'bg-[#122E23] border-[#1E4336] text-white placeholder:text-gray-500 focus:border-[#22C55E]'
                              : 'bg-gray-50/50 border-gray-200 text-gray-800 placeholder:text-gray-400 focus:border-[#16A34A] focus:bg-white'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                        aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Password Error Messages */}
                {errors.password && (
                  <p className="text-[11px] text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 flex-shrink-0" />
                    <span>{errors.password}</span>
                  </p>
                )}
                {errors.confirmPassword && (
                  <p className="text-[11px] text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 flex-shrink-0" />
                    <span>{errors.confirmPassword}</span>
                  </p>
                )}

                {/* Password Strength Indicator */}
                {formData.password && (
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-gray-500 dark:text-gray-400">Password strength:</span>
                      <span
                        className={`font-semibold ${
                          passwordStrength.score <= 1
                            ? 'text-red-500'
                            : passwordStrength.score === 2
                              ? 'text-amber-500'
                              : 'text-emerald-500'
                        }`}
                      >
                        {passwordStrength.label}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${passwordStrength.color} ${passwordStrength.width}`}
                      />
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-3 py-3 px-4 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-[#16A34A] to-[#15803D] hover:from-[#15803D] hover:to-[#0F392B] shadow-[0_4px_14px_rgba(22,163,74,0.35)] hover:shadow-[0_6px_20px_rgba(22,163,74,0.45)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 active:scale-[0.99]"
                >
                  {isLoading ? (
                    <span>Creating account...</span>
                  ) : (
                    <>
                      <span>Create Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Already have an account? Sign in */}
              <div className="mt-5 text-center pt-3 border-t border-gray-100 dark:border-[#1E4336]">
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={onNavigateToLogin}
                    className="font-bold text-[#16A34A] hover:text-[#15803D] dark:text-[#4ADE80] dark:hover:text-[#86EFAC] hover:underline cursor-pointer transition-colors"
                  >
                    Sign in
                  </button>
                </p>
              </div>
            </>
          )}
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-6 py-4 text-center text-xs text-gray-400 z-10">
        EcoTrack Environmental Action Platform &copy; 2026. All rights reserved.
      </footer>
    </div>
  );
}
