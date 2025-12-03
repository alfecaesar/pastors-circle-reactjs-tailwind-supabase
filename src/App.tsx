import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { supabase } from './lib/supabase';
import Auth from './components/Auth';
import ProfileSetup from './components/ProfileSetup';
import Dashboard from './components/Dashboard';
import LandingPage from './components/LandingPage';
import Footer from './components/Footer';
import { PrivacyPolicy, TermsOfService } from './components/PolicyPages';
import ChatWidget from './components/ChatWidget';

function AppContent() {
  const { user, loading: authLoading } = useAuth();
  const [hasProfile, setHasProfile] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [currentPage, setCurrentPage] = useState<'landing' | 'privacy' | 'terms'>('landing');

  useEffect(() => {
    if (user) {
      checkProfile();
    } else {
      setCheckingProfile(false);
    }
  }, [user]);

  const checkProfile = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('pastor_profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    setHasProfile(!!data);
    setCheckingProfile(false);
  };

  const handleFooterNavigation = (page: 'home' | 'about' | 'why-join' | 'contact' | 'privacy' | 'terms') => {
    if (page === 'privacy') {
      setCurrentPage('privacy');
      window.scrollTo(0, 0);
    } else if (page === 'terms') {
      setCurrentPage('terms');
      window.scrollTo(0, 0);
    } else {
      setCurrentPage('landing');
      window.scrollTo(0, 0);
    }
  };

  if (authLoading || checkingProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-slate-900"></div>
      </div>
    );
  }

  if (!user) {
    if (showAuth) {
      return (
        <>
          <Auth />
          <Footer onNavigate={handleFooterNavigation} />
        </>
      );
    }

    return (
      <>
        {currentPage === 'landing' && <LandingPage onNavigateToAuth={() => setShowAuth(true)} />}
        {currentPage === 'privacy' && <PrivacyPolicy />}
        {currentPage === 'terms' && <TermsOfService />}
        <Footer onNavigate={handleFooterNavigation} />
      </>
    );
  }

  if (!hasProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <ProfileSetup onComplete={() => setHasProfile(true)} />
      </div>
    );
  }

  return (
    <>
      <Dashboard />
      <Footer />
      <ChatWidget />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
