import React, { useState, useEffect } from 'react';
import BackgroundEnvironment from './components/BackgroundEnvironment';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import AnimatedEarth from './components/AnimatedEarth';
import LoginCard from './components/LoginCard';
import Toast from './components/Toast';
import FeatureModal from './components/FeatureModal';
import AboutSection from './components/AboutSection';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import DashboardLayout from './components/DashboardLayout';
import EcoBot from './components/chatbot/EcoBot';
import { getAuthState, logoutUser, fetchCurrentUser, DEMO_ADMIN } from './services/auth';
import { getStoredTheme, setStoredTheme, applyThemeToDOM } from './services/theme';
import { Leaf, TriangleAlert, Users, BarChart3, Mail } from 'lucide-react';

export default function App() {
  // Authentication & Session
  const [auth, setAuth] = useState(() => getAuthState());

  // Dashboard Active Tab: 'activities' | 'campaigns' | 'report-issue' | 'impact' | 'leaderboard' | 'settings'
  const [dashboardTab, setDashboardTab] = useState('activities');

  // Navigation View: 'home' | 'login' | 'register' | 'dashboard'
  const [currentView, setCurrentView] = useState(() => {
    const hash = (window.location.hash || '').replace('#', '');
    const pathname = window.location.pathname;
    if (hash === 'register' || pathname === '/register') return 'register';
    if (hash === 'dashboard') {
      const initialAuth = getAuthState();
      return initialAuth.isAuthenticated ? 'dashboard' : 'login';
    }
    if (hash === 'login' || pathname === '/login') return 'login';
    return 'home';
  });

  const [activeNav, setActiveNav] = useState('home');

  // Theme Management (Light by default for first-time visitors, persisted in localStorage)
  const [theme, setThemeState] = useState(() => getStoredTheme());
  const isDarkMode = theme === 'dark';

  const [toast, setToast] = useState(null);
  const [selectedFeature, setSelectedFeature] = useState(null);

  // Verify server session on initial load
  useEffect(() => {
    fetchCurrentUser().then((sessionData) => {
      if (sessionData?.isAuthenticated) {
        setAuth(sessionData);
      }
    });
  }, []);

  // Synchronize theme with DOM root class on load & change
  useEffect(() => {
    applyThemeToDOM(theme);
  }, [theme]);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setStoredTheme(nextTheme);
    setThemeState(nextTheme);
  };

  const handleThemeChange = (newTheme) => {
    const valid = setStoredTheme(newTheme);
    setThemeState(valid);
  };

  // Sync hash with browser URL
  useEffect(() => {
    const handleHashChange = () => {
      const hash = (window.location.hash || '').replace('#', '');
      const pathname = window.location.pathname;
      if (hash === 'register' || pathname === '/register') {
        setCurrentView('register');
      } else if (hash === 'dashboard') {
        if (auth.isAuthenticated) {
          setCurrentView('dashboard');
        } else {
          setCurrentView('login');
          showToast({
            type: 'info',
            title: 'Sign In Required',
            message: 'Please sign in to access the activity dashboard.',
          });
        }
      } else if (hash === 'login' || pathname === '/login') {
        setCurrentView('login');
      } else if (hash === '' || hash === 'home') {
        setCurrentView('home');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, [auth.isAuthenticated]);

  const navigateToView = (viewName) => {
    if (viewName === 'dashboard' && !auth.isAuthenticated) {
      setCurrentView('login');
      window.location.hash = 'login';
      showToast({
        type: 'info',
        title: 'Sign In Required',
        message: 'Please sign in to access the activity dashboard.',
      });
      return;
    }

    setCurrentView(viewName);
    window.location.hash = viewName === 'home' ? '' : viewName;
    if (viewName === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const showToast = ({ type, title, message }) => {
    setToast({ type, title, message });
    setTimeout(() => {
      setToast((current) => (current?.title === title ? null : current));
    }, 4500);
  };

  const handleLoginSuccess = (userData) => {
    setAuth({ isAuthenticated: true, user: userData });
    setCurrentView('dashboard');
    window.location.hash = 'dashboard';
    showToast({
      type: 'success',
      title: `Welcome, ${userData?.name?.split(' ')[0] || 'User'}!`,
      message: 'Logged in successfully. Opening Activity Dashboard...',
    });
  };

  const handleLogout = async () => {
    await logoutUser();
    setAuth({ isAuthenticated: false, user: null });
    setCurrentView('login');
    window.location.hash = 'login';
    showToast({
      type: 'info',
      title: 'Signed Out',
      message: 'Your session has ended. Returned to login page.',
    });
  };

  const handleNavClick = (id) => {
    setActiveNav(id);
    if (id === 'home') {
      if (currentView !== 'home') navigateToView('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (id === 'dashboard') {
      navigateToView('dashboard');
    } else if (id === 'about' || id === 'features') {
      if (currentView !== 'home') navigateToView('home');
      setTimeout(() => {
        const el = document.getElementById('about');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    } else if (id === 'impact') {
      setSelectedFeature({
        title: 'Global Impact Matrix',
        icon: BarChart3,
        description: 'Over 10,000 environmental actions documented with real-time carbon offset verification across 42 countries.',
      });
    } else if (id === 'contact') {
      setSelectedFeature({
        title: 'Connect with EcoTrack',
        icon: Mail,
        description: 'Have questions or want to partner with us on local environmental conservation? Reach out to team@ecotrack.org.',
      });
    }
  };

  const handleFeatureSelect = (featureInput) => {
    if (featureInput && typeof featureInput === 'object') {
      setSelectedFeature(featureInput);
      return;
    }

    const featureMap = {
      'Track Activities': {
        title: 'Track Activities',
        icon: Leaf,
        description: 'Log and monitor daily eco actions: cycling to work, zero-waste shopping, composting, and home solar usage.',
      },
      'Report Issues': {
        title: 'Report Issues',
        icon: TriangleAlert,
        description: 'Spot environmental violations, illegal dump sites, or degraded trails. Pin geo-coordinates for swift municipal action.',
      },
      'Join Campaigns': {
        title: 'Join Campaigns',
        icon: Users,
        description: 'Unite with local volunteers for weekend beach cleanups, community tree planting, and biodiversity censuses.',
      },
      'See Impact': {
        title: 'See Impact',
        icon: BarChart3,
        description: 'Visualize your carbon offset score, community leaderboard rankings, and tangible environmental savings.',
      },
    };

    setSelectedFeature(featureMap[featureInput] || {
      title: featureInput,
      icon: Leaf,
      description: 'Join thousands of proactive citizens taking measurable environmental action today.',
    });
  };

  const handleBotNavigation = (target) => {
    if (['activities', 'campaigns', 'report-issue', 'impact', 'leaderboard', 'settings'].includes(target)) {
      if (!auth.isAuthenticated) {
        const res = loginDemo(DEMO_ADMIN.email, DEMO_ADMIN.password);
        if (res.success) {
          setAuth({ isAuthenticated: true, user: res.user });
        }
      }
      setDashboardTab(target);
      setCurrentView('dashboard');
      window.location.hash = 'dashboard';
    } else if (target === 'home') {
      navigateToView('home');
    } else if (target === 'login') {
      navigateToView('login');
    }
  };

  return (
    <>
      {/* 1. Render Protected Dashboard */}
      {currentView === 'dashboard' && auth.isAuthenticated && (
        <div className={`relative min-h-screen w-full transition-colors duration-200 ${
          isDarkMode ? 'bg-[#0A1B14]' : 'bg-[#F8FAF7]'
        }`}>
          <DashboardLayout
            user={auth.user}
            onLogout={handleLogout}
            onNavigateToPublic={() => navigateToView('home')}
            onToast={showToast}
            isDarkMode={isDarkMode}
            onToggleTheme={handleToggleTheme}
            onThemeChange={handleThemeChange}
            activeTab={dashboardTab}
            onSelectTab={setDashboardTab}
          />
        </div>
      )}

      {/* 2. Render Login Page */}
      {currentView === 'login' && (
        <div className={`relative min-h-screen w-full transition-colors duration-200 ${
          isDarkMode ? 'bg-[#0A1B14]' : 'bg-white'
        }`}>
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onNavigateToHome={() => navigateToView('home')}
            onNavigateToRegister={() => navigateToView('register')}
          />
        </div>
      )}

      {/* 2b. Render Separate Registration Page */}
      {currentView === 'register' && (
        <div className={`relative min-h-screen w-full transition-colors duration-200 ${
          isDarkMode ? 'bg-[#0A1B14]' : 'bg-white'
        }`}>
          <RegisterPage
            onNavigateToLogin={() => navigateToView('login')}
            onNavigateToHome={() => navigateToView('home')}
            isDarkMode={isDarkMode}
          />
        </div>
      )}

      {/* 3. Render Public Website & About Section */}
      {currentView === 'home' && (
        <div className={`relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden ${isDarkMode ? 'dark' : 'nature-mode'}`}>
          {/* 1. Transparent Sticky Top Navigation Bar */}
          <Navbar
            activeNav={activeNav}
            setActiveNav={setActiveNav}
            isDarkMode={isDarkMode}
            setIsDarkMode={handleToggleTheme}
            onSignUpClick={() => navigateToView('login')}
            onNavigate={handleNavClick}
          />

          {/* 2. Section 1: Hero Fullscreen Composition */}
          <div id="home" className="relative z-10 min-h-[calc(100vh-76px)] flex flex-col justify-center px-6 sm:px-10 lg:px-14 xl:px-20 max-w-[1600px] mx-auto w-full py-4 sm:py-6 overflow-hidden">
            {/* Fullscreen Dark Forest Atmosphere for Hero */}
            <BackgroundEnvironment />

            {/* Fullscreen Row: Hero Text & Stats (Left), Earth (Center/Back), Login Card (Right) */}
            <div className="relative flex-1 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-4 my-auto">
              {/* LEFT: Hero Content & Feature Buttons & Bottom Stats */}
              <div className="relative z-20 w-full lg:w-[44%] flex flex-col justify-center">
                <HeroSection
                  onFeatureClick={(btn) => {
                    if (btn.title === 'Track Activities' || btn.id === 'activities') {
                      navigateToView('dashboard');
                    } else {
                      setSelectedFeature(btn);
                    }
                  }}
                />
              </div>

              {/* CENTER: Glowing Animated Earth */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 overflow-visible lg:translate-x-[4%]">
                <div className="w-[340px] sm:w-[500px] md:w-[620px] lg:w-[760px] xl:w-[860px] pointer-events-auto">
                  <AnimatedEarth onSelectFeature={handleFeatureSelect} />
                </div>
              </div>

              {/* RIGHT: Glassmorphism Login Card */}
              <div className="relative z-30 w-full lg:w-[38%] flex justify-center lg:justify-end">
                <LoginCard
                  onToast={showToast}
                  onLoginSuccess={handleLoginSuccess}
                />
              </div>
            </div>
          </div>

          {/* 3. Section 2: WHAT ECOTRACK DOES (About & Feature Highlights Section) */}
          <AboutSection onSelectFeature={(featureObj) => {
            if (featureObj?.title?.includes('Track Activities') || featureObj?.title?.includes('Track Environmental')) {
              navigateToView('dashboard');
            } else {
              handleFeatureSelect(featureObj);
            }
          }} />

          {/* 4. Minimalist Premium Footer */}
          <footer className="relative z-20 w-full border-t border-[#54F0AE]/20 bg-[#031611]/90 backdrop-blur-xl py-8 px-6 sm:px-12 text-center text-xs text-[#9EB3A8]">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-[#54F0AE]" />
                <span className="font-bold text-white font-['Outfit'] tracking-wide">EcoTrack</span>
                <span className="text-gray-500">|</span>
                <span>Empowering grassroots environmental action worldwide</span>
              </div>
              <div className="flex items-center gap-6">
                <button onClick={() => handleNavClick('home')} className="hover:text-white transition-colors cursor-pointer">Home</button>
                <button onClick={() => handleNavClick('about')} className="hover:text-white transition-colors cursor-pointer">About</button>
                <button onClick={() => handleNavClick('dashboard')} className="hover:text-white transition-colors cursor-pointer text-[#54F0AE]">Activity Dashboard</button>
                <button onClick={() => navigateToView('login')} className="hover:text-white transition-colors cursor-pointer">Sign In</button>
              </div>
              <div className="flex items-center gap-1">
                <span>Built with care for a greener future</span>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* Interactive Toast Notifications */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Feature Detail Modal */}
      <FeatureModal
        feature={selectedFeature}
        onClose={() => setSelectedFeature(null)}
      />

      {/* Persistent EcoBot Sustainability Chatbot */}
      <EcoBot
        isDarkMode={isDarkMode}
        onNavigateAction={handleBotNavigation}
      />
    </>
  );
}
