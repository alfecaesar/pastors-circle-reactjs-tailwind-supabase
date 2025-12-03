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
  ChevronDown,
} from 'lucide-react';
import Forums from './Forums';
import ForumDetail from './ForumDetail';
import PostDetail from './PostDetail';
import Mentorship from './Mentorship';
import Donations from './Donations';
import PastorProfile from './PastorProfile';
import ProfileSetup from './ProfileSetup';

type View = 'dashboard' | 'community' | 'forums' | 'mentorship' | 'donations' | 'profile';

interface Profile {
  id?: string;
  full_name: string;
  email?: string | null;
  church_name: string | null;
  denomination: string | null;
  years_in_ministry: number;
  location: string | null;
  bio: string | null;
  photo_url: string | null;
  specializations: string[];
}

interface ForumActivityItem {
  id: string;
  title: string;
  created_at: string;
  forum_title: string;
}

interface DonationItem {
  id: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  message: string | null;
}

interface MentorshipGroupSummary {
  id: string;
  name: string;
  description: string | null;
  members_count: number;
  latest_member_name: string | null;
  latest_member_joined_at: string | null;
}

export default function Dashboard() {
  const { signOut, user } = useAuth();
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedForumId, setSelectedForumId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [latestMembers, setLatestMembers] = useState<Profile[]>([]);
  const [recentForumActivity, setRecentForumActivity] = useState<
    ForumActivityItem[]
  >([]);
  const [recentDonations, setRecentDonations] = useState<DonationItem[]>([]);
  const [mentorshipGroups, setMentorshipGroups] = useState<
    MentorshipGroupSummary[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  useEffect(() => {
    if (currentView === 'dashboard' || currentView === 'community') {
      loadDashboardData();
    }
  }, [currentView, user]);

  const loadDashboardData = async () => {
    if (!user) return;

    setLoading(true);

    const profilesPromise = supabase
      .from('pastor_profiles')
      .select('*')
      .order('created_at', { ascending: false });

    const forumActivityPromise = supabase
      .from('forum_posts')
      .select(
        `
        id,
        title,
        created_at,
        forums:forums (
          title,
          created_by
        )
      `
      )
      .order('created_at', { ascending: false })
      .limit(10);

    const donationsPromise = supabase
      .from('donations')
      .select('id, amount, currency, status, created_at, message, donor_id')
      .order('created_at', { ascending: false })
      .limit(5);

    const mentorshipGroupsPromise = supabase
      .from('mentorship_groups')
      .select('id, name, description, created_by')
      .eq('created_by', user.id);

    const [profilesResult, forumActivityResult, donationsResult, groupsResult] =
      await Promise.all([
        profilesPromise,
        forumActivityPromise,
        donationsPromise,
        mentorshipGroupsPromise,
      ]);

    if (profilesResult.data) {
      setProfiles(profilesResult.data as Profile[]);
      setLatestMembers((profilesResult.data as Profile[]).slice(0, 6));
    }

    if (forumActivityResult.data) {
      const items: ForumActivityItem[] = (forumActivityResult.data as any[])
        .filter((row) => row.forums && row.forums.created_by === user.id)
        .slice(0, 5)
        .map((row) => ({
          id: row.id,
          title: row.title,
          created_at: row.created_at,
          forum_title: row.forums.title,
        }));
      setRecentForumActivity(items);
    }

    if (donationsResult.data) {
      const donationsForUser: DonationItem[] = (donationsResult.data as any[])
        .filter((row) => row.donor_id === user.id || row.donor_id === null)
        .slice(0, 5)
        .map((row) => ({
          id: row.id,
          amount: Number(row.amount),
          currency: row.currency,
          status: row.status,
          created_at: row.created_at,
          message: row.message,
        }));
      setRecentDonations(donationsForUser);
    }

    if (groupsResult.data && groupsResult.data.length > 0) {
      const groups = groupsResult.data as {
        id: string;
        name: string;
        description: string | null;
      }[];
      const groupIds = groups.map((g) => g.id);

      const { data: membershipData } = await supabase
        .from('mentorship_members')
        .select('group_id, user_id, joined_at')
        .in('group_id', groupIds);

      let latestProfilesByUser: Record<string, Profile | null> = {};

      if (membershipData && membershipData.length > 0) {
        const userIds = Array.from(
          new Set(membershipData.map((m) => m.user_id))
        );

        const { data: memberProfiles } = await supabase
          .from('pastor_profiles')
          .select('*')
          .in('id', userIds);

        if (memberProfiles) {
          latestProfilesByUser = memberProfiles.reduce(
            (acc, profile) => {
              acc[profile.id] = profile as Profile;
              return acc;
            },
            {} as Record<string, Profile | null>
          );
        }
      }

      const summaries: MentorshipGroupSummary[] = groups.map((group) => {
        const membersForGroup =
          membershipData?.filter((m) => m.group_id === group.id) ?? [];

        const latestMember = membersForGroup
          .slice()
          .sort(
            (a, b) =>
              new Date(b.joined_at).getTime() -
              new Date(a.joined_at).getTime()
          )[0];

        const latestProfile =
          latestMember && latestProfilesByUser[latestMember.user_id];

        return {
          id: group.id,
          name: group.name,
          description: group.description ?? null,
          members_count: membersForGroup.length,
          latest_member_name: latestProfile?.full_name ?? null,
          latest_member_joined_at: latestMember?.joined_at ?? null,
        };
      });

      setMentorshipGroups(summaries);
    } else {
      setMentorshipGroups([]);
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
    { id: 'dashboard' as View, label: 'Dashboard', icon: Users },
    { id: 'community' as View, label: 'Community', icon: UserCircle },
    { id: 'forums' as View, label: 'Forums', icon: MessageSquare },
    { id: 'mentorship' as View, label: 'Mentorship', icon: UserCircle },
    { id: 'donations' as View, label: 'Donate', icon: Heart },
  ];

  const currentPastorProfile = profiles.find(
    (profile) => profile.id && profile.id === user?.id
  );

  const displayName =
    currentPastorProfile?.full_name || user?.email || 'Pastor';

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

            <div className="hidden md:flex items-center gap-4">
              <div className="flex items-center gap-2">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleViewChange(item.id);
                    }}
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
              </div>

              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen((open) => !open)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition"
                >
                  {currentPastorProfile?.photo_url ? (
                    <img
                      src={currentPastorProfile.photo_url}
                      alt={displayName}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold">
                      {displayName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)}
                    </div>
                  )}
                  <div className="flex flex-col items-start">
                    <span className="text-sm font-medium text-slate-900 max-w-[140px] truncate">
                      {displayName}
                    </span>
                    <span className="text-xs text-slate-500">Pastor</span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50">
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleViewChange('profile');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Edit Profile</span>
                    </button>
                    <button
                      onClick={() => {
                        setProfileMenuOpen(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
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
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleViewChange(item.id);
                  }}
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

              <div className="border-t border-slate-200 pt-3 mt-2">
                <div className="flex items-center gap-3 px-4 py-2">
                  {currentPastorProfile?.photo_url ? (
                    <img
                      src={currentPastorProfile.photo_url}
                      alt={displayName}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold">
                      {displayName
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .toUpperCase()
                        .slice(0, 2)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {displayName}
                    </p>
                    <p className="text-xs text-slate-500">Pastor</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleViewChange('profile');
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition text-sm"
                >
                  <Settings className="w-4 h-4" />
                  <span>Edit Profile</span>
                </button>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    signOut();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition text-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'dashboard' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">
                Pastor Dashboard
              </h2>
              <p className="text-slate-600 mt-1">
                Overview of your community, forums, donations, and mentorship
                activity
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-slate-900"></div>
              </div>
            ) : (
              <>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-slate-600">
                        Community size
                      </p>
                      <Users className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">
                      {profiles.length}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Total pastors in the network
                    </p>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-slate-600">
                        Your forums activity
                      </p>
                      <MessageSquare className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">
                      {recentForumActivity.length}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Recent posts in forums you created
                    </p>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-slate-600">
                        Recent donations
                      </p>
                      <Heart className="w-4 h-4 text-rose-400" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">
                      {recentDonations.length}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Latest gifts you or anonymous donors have given
                    </p>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm font-medium text-slate-600">
                        Mentorship groups
                      </p>
                      <UserCircle className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="text-2xl font-bold text-slate-900">
                      {mentorshipGroups.length}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Groups you facilitate
                    </p>
                  </div>
                </div>

                <div className="space-y-8">
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-slate-900">
                        Latest pastor community members
                      </h3>
                      <p className="text-xs text-slate-500">
                        Showing the most recently joined pastors
                      </p>
                    </div>

                    {latestMembers.length === 0 ? (
                      <div className="text-center py-8 bg-white rounded-xl border border-slate-200">
                        <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-600 text-sm">
                          No profiles yet. Complete your profile to get
                          started!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {latestMembers.map((profile) => (
                          <div
                            key={profile.id ?? profile.full_name}
                            className="flex items-start gap-3 bg-white border border-slate-200 rounded-xl p-3"
                          >
                            {profile.photo_url ? (
                              <img
                                src={profile.photo_url}
                                alt={profile.full_name}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold">
                                {profile.full_name
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .toUpperCase()
                                  .slice(0, 2)}
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {profile.full_name}
                              </p>
                              {profile.specializations &&
                                profile.specializations.length > 0 && (
                                  <div className="mt-1 flex flex-wrap gap-1">
                                    {profile.specializations.map((spec) => (
                                      <span
                                        key={spec}
                                        className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-700"
                                      >
                                        {spec}
                                      </span>
                                    ))}
                                  </div>
                                )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-slate-900">
                        Recent activity in your forums
                      </h3>
                      <p className="text-xs text-slate-500">
                        Posts in forums you created
                      </p>
                    </div>

                    {recentForumActivity.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
                        No recent posts yet. Create a forum and start a
                        conversation.
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                        {recentForumActivity.map((item) => (
                          <div
                            key={item.id}
                            className="px-4 py-3 flex items-start justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {item.title}
                              </p>
                              <p className="text-xs text-slate-500">
                                Forum: {item.forum_title}
                              </p>
                            </div>
                            <p className="text-xs text-slate-400 whitespace-nowrap">
                              {new Date(item.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                      Recent donations
                    </h3>
                    {recentDonations.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
                        No recent donations yet.
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                        {recentDonations.map((donation) => (
                          <div
                            key={donation.id}
                            className="px-4 py-3 flex items-start justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {donation.currency} {donation.amount.toFixed(2)}
                              </p>
                              <p className="text-xs text-slate-500 capitalize">
                                {donation.status}
                                {donation.message
                                  ? ` • "${donation.message}"`
                                  : ''}
                              </p>
                            </div>
                            <p className="text-xs text-slate-400 whitespace-nowrap">
                              {new Date(
                                donation.created_at
                              ).toLocaleDateString()}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-4">
                      Mentorship groups & latest subscribers
                    </h3>
                    {mentorshipGroups.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-xl p-4 text-sm text-slate-600">
                        You are not leading any mentorship groups yet.
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                        {mentorshipGroups.map((group) => (
                          <div key={group.id} className="px-4 py-3 space-y-1">
                            <p className="text-sm font-medium text-slate-900">
                              {group.name}
                            </p>
                            {group.description && (
                              <p className="text-xs text-slate-500 line-clamp-2">
                                {group.description}
                              </p>
                            )}
                            <p className="text-xs text-slate-500">
                              Members: {group.members_count}
                            </p>
                            <p className="text-xs text-slate-500">
                              Latest subscriber:{' '}
                              {group.latest_member_name
                                ? `${group.latest_member_name} on ${new Date(
                                    group.latest_member_joined_at as string
                                  ).toLocaleDateString()}`
                                : 'No subscribers yet'}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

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
              setCurrentView('dashboard');
              if (currentView === 'dashboard') {
                loadDashboardData();
              }
            }}
          />
        )}
      </main>
    </div>
  );
}
