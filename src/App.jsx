import React, { useState, useEffect, useCallback } from 'react';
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
import AdminLoginPage from './components/AdminLoginPage';
import AdminDashboard from './components/AdminDashboard';
import DashboardLayout from './components/DashboardLayout';
import EcoBot from './components/chatbot/EcoBot';
import { getAuthState, logoutUser, fetchCurrentUser } from './services/auth';
import { getStoredTheme, setStoredTheme, applyThemeToDOM } from './services/theme';
import { Leaf, TriangleAlert, Users, BarChart3, Mail } from 'lucide-react';

const STUDENT_TAB_MAP = {
  activities: 'activities',
  'track-activities': 'activities',
  campaigns: 'campaigns',
  'report-issue': 'report-issue',
  reports: 'report-issue',
  report: 'report-issue',
  impact: 'impact',
  leaderboard: 'leaderboard',
  settings: 'settings',
};

/**
 * Route parser for clean pathnames and fallback hash navigation
 */
function parseCurrentRoute() {
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  const rawHash = (window.location.hash || '').replace(/^#+/, '').replace(/\/+$/, '');
  const cleanHash = rawHash.replace(/^\/+/, '');

  // 1. Administrator Routes
  if (pathname === '/admin/login' || cleanHash === 'admin/login' || cleanHash === 'admin-login') {
    return { view: 'admin-login', path: '/admin/login' };
  }
  if (pathname === '/admin/dashboard' || pathname.startsWith('/admin') || cleanHash === 'admin/dashboard' || cleanHash === 'admin-dashboard' || cleanHash === 'admin') {
    return { view: 'admin-dashboard', path: '/admin/dashboard' };
  }

  // 2. Authentication Routes
  if (pathname === '/login' || cleanHash === 'login') {
    return { view: 'login', path: '/login' };
  }
  if (pathname === '/register' || cleanHash === 'register') {
    return { view: 'register', path: '/register' };
  }

  // 3. Student Dashboard & Tabs
  const tabFromHash = STUDENT_TAB_MAP[cleanHash];
  let tabFromPath = null;
  if (pathname.startsWith('/dashboard/')) {
    const sub = pathname.replace('/dashboard/', '');
    tabFromPath = STUDENT_TAB_MAP[sub];
  } else if (pathname !== '/' && pathname !== '/dashboard') {
    const sub = pathname.replace(/^\//, '');
    tabFromPath = STUDENT_TAB_MAP[sub];
  }

  const resolvedTab = tabFromHash || tabFromPath;

  if (pathname === '/dashboard' || cleanHash === 'dashboard' || resolvedTab) {
    return {
      view: 'dashboard',
      path: '/dashboard',
      tab: resolvedTab || 'activities',
    };
  }

  // 4. Default / Root -> Public EcoTrack Homepage
  return { view: 'home', path: '/' };
}

export default function App() {
  // Authentication & Session state initialized from local cache, validated by backend
  const [auth, setAuth] = useState(() => getAuthState());

  // Dashboard Active Tab
  const [dashboardTab, setDashboardTab] = useState(() => {
    const route = parseCurrentRoute();
    return route.tab || 'activities';
  });

  // Current view: 'home' | 'login' | 'register' | 'admin-login' | 'dashboard' | 'admin-dashboard'
  const [currentView, setCurrentView] = useState(() => {
    const route = parseCurrentRoute();
    const initialAuth = getAuthState();

    if (!initialAuth.isAuthenticated) {
      if (route.view === 'dashboard' || route.view === 'admin-dashboard') {
        return 'login';
      }
      return route.view;
    }

    // Authenticated user
    if (route.view === 'login' || route.view === 'register') {
      return initialAuth.user?.role === 'admin' ? 'admin-dashboard' : 'dashboard';
    }
    if (route.view === 'admin-login') {
      return initialAuth.user?.role === 'admin' ? 'admin-dashboard' : 'dashboard';
    }
    return route.view;
  });

  const [activeNav, setActiveNav] = useState('home');

  // Theme Management
  const [theme, setThemeState] = useState(() => getStoredTheme());
  const isDarkMode = theme === 'dark';

  const [toast, setToast] = useState(null);
  const [selectedFeature, setSelectedFeature] = useState(null);

  const showToast = useCallback(({ type, title, message }) => {
    setToast({ type, title, message });
    setTimeout(() => {
      setToast((current) => (current?.title === title ? null : current));
    }, 4500);
  }, []);

  // Verify server session with backend MySQL session on initial load
  useEffect(() => {
    fetchCurrentUser().then((sessionData) => {
      if (sessionData) {
        setAuth(sessionData);
      }
    });
  }, []);

  // Synchronize theme with DOM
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

  /**
   * Route synchronizer and authorization guard:
   * - Logged-out visitor:
   *   / -> Public homepage
   *   /login -> Login page
   *   /register -> Registration page
   *   /admin/login -> Administrator Login page
   *   Protected dashboard routes -> Redirect to /login
   * - Authenticated student:
   *   / -> Public homepage remains accessible
   *   /login -> Redirect to student dashboard
   *   /register -> Redirect to student dashboard
   *   Student dashboard -> Accessible
   *   Admin dashboard -> Access denied
   * - Authenticated administrator:
   *   / -> Public homepage remains accessible
   *   /admin/login -> Redirect to admin dashboard
   *   /admin/dashboard -> Accessible
   */
  const syncRoute = useCallback(() => {
    const route = parseCurrentRoute();
    const isAuth = auth.isAuthenticated;
    const userRole = auth.user?.role || 'student';

    if (!isAuth) {
      // 1. Unauthenticated Visitor
      if (route.view === 'home') {
        setCurrentView('home');
        setActiveNav('home');
        return;
      }
      if (route.view === 'login') {
        setCurrentView('login');
        return;
      }
      if (route.view === 'register') {
        setCurrentView('register');
        return;
      }
      if (route.view === 'admin-login') {
        setCurrentView('admin-login');
        return;
      }
      if (route.view === 'dashboard' || route.view === 'admin-dashboard') {
        // Protected dashboard routes redirect to /login
        window.history.replaceState(null, '', '/login');
        window.location.hash = '';
        setCurrentView('login');
        showToast({
          type: 'info',
          title: 'Sign In Required',
          message: 'Please sign in to access the activity dashboard.',
        });
        return;
      }
    } else {
      // 2. Authenticated User
      if (route.view === 'home') {
        // Public homepage remains accessible without redirecting
        setCurrentView('home');
        setActiveNav('home');
        return;
      }
      if (route.view === 'login' || route.view === 'register') {
        // Redirect authenticated user to their respective dashboard
        const target = userRole === 'admin' ? '/admin/dashboard' : '/dashboard';
        window.history.replaceState(null, '', target);
        window.location.hash = '';
        setCurrentView(userRole === 'admin' ? 'admin-dashboard' : 'dashboard');
        return;
      }
      if (route.view === 'admin-login') {
        if (userRole === 'admin') {
          window.history.replaceState(null, '', '/admin/dashboard');
          window.location.hash = '';
          setCurrentView('admin-dashboard');
        } else {
          window.history.replaceState(null, '', '/dashboard');
          window.location.hash = '';
          setCurrentView('dashboard');
          showToast({
            type: 'info',
            title: 'Student Session Active',
            message: 'You are signed in as a student. Directing to student dashboard.',
          });
        }
        return;
      }
      if (route.view === 'dashboard') {
        if (userRole === 'admin') {
          setCurrentView('admin-dashboard');
          return;
        }
        setCurrentView('dashboard');
        if (route.tab) {
          setDashboardTab(route.tab);
        }
        return;
      }
      if (route.view === 'admin-dashboard') {
        setCurrentView('admin-dashboard');
        return;
      }
    }
  }, [auth.isAuthenticated, auth.user, showToast]);

  // Listen to popstate and hashchange events
  useEffect(() => {
    syncRoute();
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, [syncRoute]);

  /**
   * Programmatic Navigation Helper
   */
  const navigateTo = (targetPath, tab = null) => {
    const targetHash = tab ? `#${tab}` : '';
    const fullTarget = `${targetPath}${targetHash}`;

    if (tab) {
      setDashboardTab(tab);
    }

    if (window.location.pathname !== targetPath || (tab && window.location.hash !== targetHash)) {
      window.history.pushState(null, '', fullTarget);
    } else if (!tab && window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }

    // Direct state transition
    if (targetPath === '/') {
      setCurrentView('home');
      setActiveNav('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (targetPath === '/login') {
      if (auth.isAuthenticated) {
        const dest = auth.user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';
        window.history.replaceState(null, '', dest);
        setCurrentView(auth.user?.role === 'admin' ? 'admin-dashboard' : 'dashboard');
      } else {
        setCurrentView('login');
      }
    } else if (targetPath === '/register') {
      if (auth.isAuthenticated) {
        const dest = auth.user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';
        window.history.replaceState(null, '', dest);
        setCurrentView(auth.user?.role === 'admin' ? 'admin-dashboard' : 'dashboard');
      } else {
        setCurrentView('register');
      }
    } else if (targetPath === '/admin/login') {
      if (auth.isAuthenticated && auth.user?.role === 'admin') {
        window.history.replaceState(null, '', '/admin/dashboard');
        setCurrentView('admin-dashboard');
      } else if (auth.isAuthenticated) {
        window.history.replaceState(null, '', '/dashboard');
        setCurrentView('dashboard');
      } else {
        setCurrentView('admin-login');
      }
    } else if (targetPath === '/dashboard') {
      if (!auth.isAuthenticated) {
        window.history.replaceState(null, '', '/login');
        setCurrentView('login');
        showToast({
          type: 'info',
          title: 'Sign In Required',
          message: 'Please sign in to access the activity dashboard.',
        });
      } else {
        setCurrentView('dashboard');
      }
    } else if (targetPath === '/admin/dashboard') {
      if (!auth.isAuthenticated) {
        window.history.replaceState(null, '', '/admin/login');
        setCurrentView('admin-login');
        showToast({
          type: 'info',
          title: 'Administrator Login Required',
          message: 'Please sign in with administrator credentials.',
        });
      } else {
        setCurrentView('admin-dashboard');
      }
    }
  };

  const handleLoginSuccess = (userData) => {
    setAuth({ isAuthenticated: true, user: userData });
    if (userData?.role === 'admin') {
      navigateTo('/admin/dashboard');
      showToast({
        type: 'success',
        title: `Welcome, Administrator!`,
        message: 'Signed in with institutional privileges. Opening Admin Dashboard...',
      });
    } else {
      navigateTo('/dashboard');
      showToast({
        type: 'success',
        title: `Welcome, ${userData?.name?.split(' ')[0] || 'User'}!`,
        message: 'Logged in successfully. Opening Activity Dashboard...',
      });
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    setAuth({ isAuthenticated: false, user: null });
    navigateTo('/login');
    showToast({
      type: 'info',
      title: 'Signed Out',
      message: 'Your session has ended.',
    });
  };

  const handleNavClick = (id) => {
    setActiveNav(id);
    if (id === 'home') {
      navigateTo('/');
    } else if (id === 'dashboard') {
      navigateTo('/dashboard');
    } else if (id === 'about' || id === 'features') {
      if (currentView !== 'home') {
        navigateTo('/');
      }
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
        navigateTo('/login');
        showToast({
          type: 'info',
          title: 'Sign In Required',
          message: 'Please sign in to explore this dashboard feature.',
        });
        return;
      }
      navigateTo('/dashboard', target);
    } else if (target === 'home') {
      navigateTo('/');
    } else if (target === 'login') {
      navigateTo('/login');
    } else if (target === 'register') {
      navigateTo('/register');
    } else if (target === 'admin' || target === 'admin/login') {
      navigateTo('/admin/login');
    }
  };

  return (
    <>
      {/* 1. Render Public EcoTrack Homepage at / */}
      {currentView === 'home' && (
        <div className={`relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden ${isDarkMode ? 'dark' : 'nature-mode'}`}>
          {/* Transparent Sticky Top Navigation Bar */}
          <Navbar
            activeNav={activeNav}
            setActiveNav={setActiveNav}
            isDarkMode={isDarkMode}
            setIsDarkMode={handleToggleTheme}
            onSignUpClick={() => {
              if (auth.isAuthenticated) {
                navigateTo(auth.user?.role === 'admin' ? '/admin/dashboard' : '/dashboard');
              } else {
                navigateTo('/login');
              }
            }}
            onNavigate={handleNavClick}
            isAuthenticated={auth.isAuthenticated}
            user={auth.user}
          />

          {/* Section 1: Hero Fullscreen Composition */}
          <div id="home" className="relative z-10 min-h-[calc(100vh-76px)] flex flex-col justify-center px-6 sm:px-10 lg:px-14 xl:px-20 max-w-[1600px] mx-auto w-full py-4 sm:py-6 overflow-hidden">
            {/* Fullscreen Dark Forest Atmosphere */}
            <BackgroundEnvironment />

            {/* Fullscreen Row: Hero Text & Stats (Left), Earth (Center/Back), Login Card (Right) */}
            <div className="relative flex-1 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-4 my-auto">
              {/* LEFT: Hero Content & Feature Buttons */}
              <div className="relative z-20 w-full lg:w-[44%] flex flex-col justify-center">
                <HeroSection
                  onFeatureClick={(btn) => {
                    if (btn.title === 'Track Activities' || btn.id === 'activities') {
                      navigateTo('/dashboard');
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

          {/* Section 2: WHAT ECOTRACK DOES (About & Feature Highlights Section) */}
          <AboutSection onSelectFeature={(featureObj) => {
            if (featureObj?.title?.includes('Track Activities') || featureObj?.title?.includes('Track Environmental')) {
              navigateTo('/dashboard');
            } else {
              handleFeatureSelect(featureObj);
            }
          }} />

          {/* Minimalist Premium Footer */}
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
                <button onClick={() => navigateTo('/dashboard')} className="hover:text-white transition-colors cursor-pointer text-[#54F0AE]">Activity Dashboard</button>
                <button onClick={() => navigateTo('/login')} className="hover:text-white transition-colors cursor-pointer">Sign In</button>
                <button onClick={() => navigateTo('/register')} className="hover:text-white transition-colors cursor-pointer">Register</button>
                <button onClick={() => navigateTo('/admin/login')} className="hover:text-white transition-colors cursor-pointer text-teal-400">Admin</button>
              </div>
              <div className="flex items-center gap-1">
                <span>Built with care for a greener future</span>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* 2. Render Login Page at /login */}
      {currentView === 'login' && (
        <div className={`relative min-h-screen w-full transition-colors duration-200 ${
          isDarkMode ? 'bg-[#0A1B14]' : 'bg-white'
        }`}>
          <LoginPage
            onLoginSuccess={handleLoginSuccess}
            onNavigateToHome={() => navigateTo('/')}
            onNavigateToRegister={() => navigateTo('/register')}
            onNavigateToAdminLogin={() => navigateTo('/admin/login')}
          />
        </div>
      )}

      {/* 3. Render Separate Registration Page at /register */}
      {currentView === 'register' && (
        <div className={`relative min-h-screen w-full transition-colors duration-200 ${
          isDarkMode ? 'bg-[#0A1B14]' : 'bg-white'
        }`}>
          <RegisterPage
            onNavigateToLogin={() => navigateTo('/login')}
            onNavigateToHome={() => navigateTo('/')}
            isDarkMode={isDarkMode}
          />
        </div>
      )}

      {/* 4. Render Separate Administrator Login Page at /admin/login */}
      {currentView === 'admin-login' && (
        <div className={`relative min-h-screen w-full transition-colors duration-200 ${
          isDarkMode ? 'bg-[#0A1B14]' : 'bg-white'
        }`}>
          <AdminLoginPage
            onLoginSuccess={handleLoginSuccess}
            onNavigateToHome={() => navigateTo('/')}
            onNavigateToStudentLogin={() => navigateTo('/login')}
            isDarkMode={isDarkMode}
          />
        </div>
      )}

      {/* 5. Render Authenticated Administrator Dashboard at /admin/dashboard */}
      {currentView === 'admin-dashboard' && (
        <AdminDashboard
          user={auth.user}
          onLogout={handleLogout}
          onNavigateToPublic={() => navigateTo('/')}
          onNavigateToStudentDashboard={() => navigateTo('/dashboard')}
          isDarkMode={isDarkMode}
          onToggleTheme={handleToggleTheme}
        />
      )}

      {/* 6. Render Protected Student Dashboard at /dashboard */}
      {currentView === 'dashboard' && auth.isAuthenticated && (
        <div className={`relative min-h-screen w-full transition-colors duration-200 ${
          isDarkMode ? 'bg-[#0A1B14]' : 'bg-[#F8FAF7]'
        }`}>
          <DashboardLayout
            user={auth.user}
            onLogout={handleLogout}
            onNavigateToPublic={() => navigateTo('/')}
            onToast={showToast}
            isDarkMode={isDarkMode}
            onToggleTheme={handleToggleTheme}
            onThemeChange={handleThemeChange}
            activeTab={dashboardTab}
            onSelectTab={(tab) => {
              setDashboardTab(tab);
              if (window.location.hash !== `#${tab}`) {
                window.location.hash = tab;
              }
            }}
          />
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
