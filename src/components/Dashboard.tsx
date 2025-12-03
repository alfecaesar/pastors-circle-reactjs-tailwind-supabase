import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  Church,
  Users,
  MessageSquare,
  Heart,
  LogOut,
  UserCircle,
  Menu,
  X,
  Settings,
} from 'lucide-react';
import Forums from './Forums';
import ForumDetail from './ForumDetail';
import PostDetail from './PostDetail';
import Mentorship from './Mentorship';
import Donations from './Donations';
import PastorProfile from './PastorProfile';
import ProfileSetup from './ProfileSetup';

type View = 'community' | 'forums' | 'mentorship' | 'donations' | 'profile';

interface Profile {
  full_name: string;
  church_name: string | null;
  denomination: string | null;
  years_in_ministry: number;
  location: string | null;
  bio: string | null;
  photo_url: string | null;
  specializations: string[];
}

export default function Dashboard() {
  const { signOut, user } = useAuth();
  const [currentView, setCurrentView] = useState<View>('community');
  const [selectedForumId, setSelectedForumId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (currentView === 'community') {
      loadProfiles();
    }
  }, [currentView]);

  const loadProfiles = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('pastor_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setProfiles(data);
    }
    setLoading(false);
  };

  const handleViewChange = (view: View) => {
    setCurrentView(view);
    setSelectedForumId(null);
    setSelectedPostId(null);
    setMobileMenuOpen(false);
  };

  const navItems = [
    { id: 'community' as View, label: 'Community', icon: Users },
    { id: 'forums' as View, label: 'Forums', icon: MessageSquare },
    { id: 'mentorship' as View, label: 'Mentorship', icon: UserCircle },
    { id: 'donations' as View, label: 'Donate', icon: Heart },
    { id: 'profile' as View, label: 'My Profile', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <div className="bg-slate-900 p-2 rounded-lg">
                <Church className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Pastor's Circle
                </h1>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleViewChange(item.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                    currentView === item.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </button>
              ))}

              <button
                onClick={() => signOut()}
                className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition ml-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>

            <button
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white">
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleViewChange(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                    currentView === item.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  {item.label}
                </button>
              ))}

              <button
                onClick={() => signOut()}
                className="w-full flex items-center gap-3 px-4 py-3 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <LogOut className="w-5 h-5" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'community' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">
                Pastor Community
              </h2>
              <p className="text-slate-600 mt-1">
                Connect with fellow pastors and church leaders
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-slate-900"></div>
              </div>
            ) : profiles.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                <Users className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600">
                  No profiles yet. Complete your profile to get started!
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {profiles.map((profile, index) => (
                  <PastorProfile key={index} profile={profile} />
                ))}
              </div>
            )}
          </div>
        )}

        {currentView === 'forums' && (
          <>
            {selectedPostId ? (
              <PostDetail
                postId={selectedPostId}
                onBack={() => setSelectedPostId(null)}
              />
            ) : selectedForumId ? (
              <ForumDetail
                forumId={selectedForumId}
                onBack={() => setSelectedForumId(null)}
                onSelectPost={(postId) => setSelectedPostId(postId)}
              />
            ) : (
              <Forums onSelectForum={(id) => setSelectedForumId(id)} />
            )}
          </>
        )}

        {currentView === 'mentorship' && <Mentorship />}

        {currentView === 'donations' && <Donations />}

        {currentView === 'profile' && (
          <ProfileSetup
            onComplete={() => {
              setCurrentView('community');
              if (currentView === 'community') {
                loadProfiles();
              }
            }}
          />
        )}
      </main>
    </div>
  );
}
