import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Users, Plus, UserCheck, ArrowRight, ArrowLeft, Calendar, Megaphone, Link as LinkIcon, Video } from 'lucide-react';

interface MentorshipGroup {
  id: string;
  name: string;
  description: string | null;
  max_members: number;
  created_at: string;
  created_by?: string | null;
  member_count?: number;
  is_member?: boolean;
}

type GroupTab = 'resources' | 'webinars' | 'announcements' | 'events';

interface Resource {
  id: string;
  title: string;
  description: string | null;
  url: string | null;
  created_at: string;
}

interface Webinar {
  id: string;
  title: string;
  description: string | null;
  start_time: string | null;
  end_time: string | null;
  join_url: string | null;
  recording_url: string | null;
  created_at: string;
}

interface Announcement {
  id: string;
  title: string;
  body: string | null;
  created_at: string;
}

interface EventItem {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  start_time: string | null;
  end_time: string | null;
  created_at: string;
}

export default function Mentorship() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<MentorshipGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroup, setNewGroup] = useState({
    name: '',
    description: '',
    max_members: 10,
  });
  const [selectedGroup, setSelectedGroup] = useState<MentorshipGroup | null>(null);
  const [activeTab, setActiveTab] = useState<GroupTab>('resources');
  const [resources, setResources] = useState<Resource[]>([]);
  const [webinars, setWebinars] = useState<Webinar[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [contentLoading, setContentLoading] = useState(false);
  const [newResource, setNewResource] = useState({ title: '', description: '', url: '' });
  const [newWebinar, setNewWebinar] = useState({
    title: '',
    description: '',
    start_time: '',
    end_time: '',
    join_url: '',
    recording_url: '',
  });
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', body: '' });
  const [newEvent, setNewEvent] = useState({
    name: '',
    description: '',
    location: '',
    start_time: '',
    end_time: '',
  });

  useEffect(() => {
    loadGroups();
  }, []);

  const loadGroups = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('mentorship_groups')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const groupsWithDetails = await Promise.all(
        data.map(async (group) => {
          const { count } = await supabase
            .from('mentorship_members')
            .select('*', { count: 'exact', head: true })
            .eq('group_id', group.id);

          const { data: membership } = await supabase
            .from('mentorship_members')
            .select('id')
            .eq('group_id', group.id)
            .eq('user_id', user.id)
            .maybeSingle();

          return {
            ...group,
            member_count: count || 0,
            is_member: !!membership,
          };
        })
      );
      setGroups(groupsWithDetails);
    }
    setLoading(false);
  };

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const { data, error } = await supabase
      .from('mentorship_groups')
      .insert({
        ...newGroup,
        created_by: user.id,
      })
      .select()
      .single();

    if (!error && data) {
      await supabase.from('mentorship_members').insert({
        group_id: data.id,
        user_id: user.id,
        role: 'mentor',
      });

      setShowCreateModal(false);
      setNewGroup({ name: '', description: '', max_members: 10 });
      loadGroups();
    }
  };

  const joinGroup = async (groupId: string) => {
    if (!user) return;

    const { error } = await supabase.from('mentorship_members').insert({
      group_id: groupId,
      user_id: user.id,
      role: 'peer',
    });

    if (!error) {
      loadGroups();
    }
  };

  const leaveGroup = async (groupId: string) => {
    if (!user) return;

    const { error } = await supabase
      .from('mentorship_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', user.id);

    if (!error) {
      loadGroups();
    }
  };

  const isOwner = (group: MentorshipGroup | null) =>
    !!group && !!user && group.created_by === user.id;

  const loadGroupContent = async (group: MentorshipGroup, tab: GroupTab) => {
    setContentLoading(true);

    if (tab === 'resources') {
      const { data } = await supabase
        .from('mentorship_resources')
        .select('id, title, description, url, created_at')
        .eq('group_id', group.id)
        .order('created_at', { ascending: false });
      setResources(data || []);
    } else if (tab === 'webinars') {
      const { data } = await supabase
        .from('mentorship_webinars')
        .select(
          'id, title, description, start_time, end_time, join_url, recording_url, created_at'
        )
        .eq('group_id', group.id)
        .order('start_time', { ascending: false });
      setWebinars(data || []);
    } else if (tab === 'announcements') {
      const { data } = await supabase
        .from('mentorship_announcements')
        .select('id, title, body, created_at')
        .eq('group_id', group.id)
        .order('created_at', { ascending: false });
      setAnnouncements(data || []);
    } else if (tab === 'events') {
      const { data } = await supabase
        .from('mentorship_events')
        .select('id, name, description, location, start_time, end_time, created_at')
        .eq('group_id', group.id)
        .order('start_time', { ascending: false });
      setEvents(data || []);
    }

    setContentLoading(false);
  };

  const openGroup = async (group: MentorshipGroup) => {
    if (!group.is_member) return;
    setSelectedGroup(group);
    setActiveTab('resources');
    await loadGroupContent(group, 'resources');
  };

  const handleTabChange = async (tab: GroupTab) => {
    if (!selectedGroup) return;
    setActiveTab(tab);
    await loadGroupContent(selectedGroup, tab);
  };

  const handleCreateResource = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedGroup || !user || !newResource.title.trim()) return;
    await supabase.from('mentorship_resources').insert({
      group_id: selectedGroup.id,
      title: newResource.title.trim(),
      description: newResource.description || null,
      url: newResource.url || null,
      created_by: user.id,
    });
    setNewResource({ title: '', description: '', url: '' });
    await loadGroupContent(selectedGroup, 'resources');
  };

  const handleCreateWebinar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedGroup || !user || !newWebinar.title.trim()) return;
    await supabase.from('mentorship_webinars').insert({
      group_id: selectedGroup.id,
      title: newWebinar.title.trim(),
      description: newWebinar.description || null,
      start_time: newWebinar.start_time || null,
      end_time: newWebinar.end_time || null,
      join_url: newWebinar.join_url || null,
      recording_url: newWebinar.recording_url || null,
      created_by: user.id,
    });
    setNewWebinar({
      title: '',
      description: '',
      start_time: '',
      end_time: '',
      join_url: '',
      recording_url: '',
    });
    await loadGroupContent(selectedGroup, 'webinars');
  };

  const handleCreateAnnouncement = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedGroup || !user || !newAnnouncement.title.trim()) return;
    await supabase.from('mentorship_announcements').insert({
      group_id: selectedGroup.id,
      title: newAnnouncement.title.trim(),
      body: newAnnouncement.body || null,
      created_by: user.id,
    });
    setNewAnnouncement({ title: '', body: '' });
    await loadGroupContent(selectedGroup, 'announcements');
  };

  const handleCreateEvent = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedGroup || !user || !newEvent.name.trim()) return;
    await supabase.from('mentorship_events').insert({
      group_id: selectedGroup.id,
      name: newEvent.name.trim(),
      description: newEvent.description || null,
      location: newEvent.location || null,
      start_time: newEvent.start_time || null,
      end_time: newEvent.end_time || null,
      created_by: user.id,
    });
    setNewEvent({
      name: '',
      description: '',
      location: '',
      start_time: '',
      end_time: '',
    });
    await loadGroupContent(selectedGroup, 'events');
  };

  const formatDateTime = (value: string | null) => {
    if (!value) return '';
    const date = new Date(value);
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-slate-900"></div>
      </div>
    );
  }

  return (
    <div>
      {!selectedGroup ? (
        <>
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Mentorship Groups
              </h2>
              <p className="text-slate-600 mt-1">
                Join peer support and coaching groups
              </p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition"
            >
              <Plus className="w-5 h-5" />
              Create Group
            </button>
          </div>

          {groups.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200">
              <Users className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-slate-600">
                No mentorship groups yet. Create the first one!
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {groups.map((group) => (
                <div
                  key={group.id}
                  className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-slate-900 mb-2">
                        {group.name}
                      </h3>
                      {group.description && (
                        <p className="text-slate-600 text-sm mb-3">
                          {group.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          <span>
                            {group.member_count}/{group.max_members} members
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {group.is_member ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => openGroup(group)}
                        className="flex-1 flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-slate-800 transition"
                      >
                        <UserCheck className="w-4 h-4" />
                        Open Group
                      </button>
                      <button
                        onClick={() => leaveGroup(group.id)}
                        className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                      >
                        Leave
                      </button>
                    </div>
                  ) : group.member_count && group.member_count >= group.max_members ? (
                    <button
                      className="w-full bg-slate-200 text-slate-500 px-4 py-2 rounded-lg font-medium cursor-not-allowed"
                      disabled
                    >
                      Full
                    </button>
                  ) : (
                    <button
                      onClick={() => joinGroup(group.id)}
                      className="w-full flex items-center justify-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition font-medium"
                    >
                      Join Group
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div>
          <button
            onClick={() => {
              setSelectedGroup(null);
            }}
            className="inline-flex items-center gap-2 text-sm text-slate-600 mb-4 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to groups
          </button>

          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {selectedGroup.name}
                </h2>
                {selectedGroup.description && (
                  <p className="text-slate-600 mt-1">
                    {selectedGroup.description}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>
                    {selectedGroup.member_count}/{selectedGroup.max_members} members
                  </span>
                </div>
                {isOwner(selectedGroup) && (
                  <span className="px-2 py-1 rounded-full bg-slate-900 text-white text-xs font-semibold">
                    Group Owner
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4 flex gap-2 border-b border-slate-200 overflow-x-auto">
              <button
                onClick={() => handleTabChange('resources')}
                className={`px-3 py-2 text-sm flex items-center gap-2 border-b-2 ${
                  activeTab === 'resources'
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <LinkIcon className="w-4 h-4" />
                Resources
              </button>
              <button
                onClick={() => handleTabChange('webinars')}
                className={`px-3 py-2 text-sm flex items-center gap-2 border-b-2 ${
                  activeTab === 'webinars'
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Video className="w-4 h-4" />
                Webinars
              </button>
              <button
                onClick={() => handleTabChange('announcements')}
                className={`px-3 py-2 text-sm flex items-center gap-2 border-b-2 ${
                  activeTab === 'announcements'
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Megaphone className="w-4 h-4" />
                Announcements
              </button>
              <button
                onClick={() => handleTabChange('events')}
                className={`px-3 py-2 text-sm flex items-center gap-2 border-b-2 ${
                  activeTab === 'events'
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-4 h-4" />
                Events
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {activeTab === 'resources' && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Resources
                  </h3>
                  {isOwner(selectedGroup) && (
                    <span className="text-xs text-slate-500">
                      Only you can add resources
                    </span>
                  )}
                </div>

                {isOwner(selectedGroup) && (
                  <form
                    onSubmit={handleCreateResource}
                    className="grid md:grid-cols-4 gap-3 mb-4"
                  >
                    <input
                      type="text"
                      placeholder="Title"
                      value={newResource.title}
                      onChange={(event) =>
                        setNewResource({ ...newResource, title: event.target.value })
                      }
                      className="md:col-span-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={newResource.description}
                      onChange={(event) =>
                        setNewResource({ ...newResource, description: event.target.value })
                      }
                      className="md:col-span-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="url"
                      placeholder="Link (optional)"
                      value={newResource.url}
                      onChange={(event) =>
                        setNewResource({ ...newResource, url: event.target.value })
                      }
                      className="md:col-span-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <button
                      type="submit"
                      className="md:col-span-1 px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800"
                    >
                      Add Resource
                    </button>
                  </form>
                )}

                {contentLoading ? (
                  <p className="text-sm text-slate-500">Loading...</p>
                ) : resources.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No resources yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {resources.map((resource) => (
                      <li
                        key={resource.id}
                        className="flex items-start justify-between gap-3 border border-slate-200 rounded-lg px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-sm text-slate-900">
                            {resource.title}
                          </p>
                          {resource.description && (
                            <p className="text-sm text-slate-600">
                              {resource.description}
                            </p>
                          )}
                          {resource.url && (
                            <a
                              href={resource.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-slate-700 mt-1 underline"
                            >
                              <LinkIcon className="w-3 h-3" />
                              Open link
                            </a>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(resource.created_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'webinars' && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Webinars
                  </h3>
                  {isOwner(selectedGroup) && (
                    <span className="text-xs text-slate-500">
                      Only you can add webinars
                    </span>
                  )}
                </div>

                {isOwner(selectedGroup) && (
                  <form
                    onSubmit={handleCreateWebinar}
                    className="grid md:grid-cols-3 gap-3 mb-4"
                  >
                    <input
                      type="text"
                      placeholder="Title"
                      value={newWebinar.title}
                      onChange={(event) =>
                        setNewWebinar({ ...newWebinar, title: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      required
                    />
                    <input
                      type="datetime-local"
                      placeholder="Start time"
                      value={newWebinar.start_time}
                      onChange={(event) =>
                        setNewWebinar({ ...newWebinar, start_time: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="datetime-local"
                      placeholder="End time"
                      value={newWebinar.end_time}
                      onChange={(event) =>
                        setNewWebinar({ ...newWebinar, end_time: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Join link"
                      value={newWebinar.join_url}
                      onChange={(event) =>
                        setNewWebinar({ ...newWebinar, join_url: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
                    />
                    <input
                      type="text"
                      placeholder="Recording link (optional)"
                      value={newWebinar.recording_url}
                      onChange={(event) =>
                        setNewWebinar({
                          ...newWebinar,
                          recording_url: event.target.value,
                        })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
                    />
                    <textarea
                      placeholder="Description (optional)"
                      value={newWebinar.description}
                      onChange={(event) =>
                        setNewWebinar({
                          ...newWebinar,
                          description: event.target.value,
                        })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
                      rows={2}
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800"
                    >
                      Add Webinar
                    </button>
                  </form>
                )}

                {contentLoading ? (
                  <p className="text-sm text-slate-500">Loading...</p>
                ) : webinars.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No webinars scheduled.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {webinars.map((webinar) => (
                      <li
                        key={webinar.id}
                        className="border border-slate-200 rounded-lg px-3 py-2"
                      >
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-medium text-sm text-slate-900">
                              {webinar.title}
                            </p>
                            {webinar.description && (
                              <p className="text-sm text-slate-600">
                                {webinar.description}
                              </p>
                            )}
                            <div className="mt-1 text-xs text-slate-500 space-y-1">
                              {webinar.start_time && (
                                <p>
                                  Starts: {formatDateTime(webinar.start_time)}
                                </p>
                              )}
                              {webinar.end_time && (
                                <p>Ends: {formatDateTime(webinar.end_time)}</p>
                              )}
                            </div>
                            <div className="mt-1 space-x-3 text-xs">
                              {webinar.join_url && (
                                <a
                                  href={webinar.join_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="underline text-slate-700"
                                >
                                  Join link
                                </a>
                              )}
                              {webinar.recording_url && (
                                <a
                                  href={webinar.recording_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="underline text-slate-700"
                                >
                                  Recording
                                </a>
                              )}
                            </div>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {formatDateTime(webinar.created_at)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'announcements' && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Announcements
                  </h3>
                  {isOwner(selectedGroup) && (
                    <span className="text-xs text-slate-500">
                      Only you can post announcements
                    </span>
                  )}
                </div>

                {isOwner(selectedGroup) && (
                  <form
                    onSubmit={handleCreateAnnouncement}
                    className="space-y-3 mb-4"
                  >
                    <input
                      type="text"
                      placeholder="Title"
                      value={newAnnouncement.title}
                      onChange={(event) =>
                        setNewAnnouncement({
                          ...newAnnouncement,
                          title: event.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      required
                    />
                    <textarea
                      placeholder="Message"
                      value={newAnnouncement.body}
                      onChange={(event) =>
                        setNewAnnouncement({
                          ...newAnnouncement,
                          body: event.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      rows={3}
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800"
                    >
                      Post Announcement
                    </button>
                  </form>
                )}

                {contentLoading ? (
                  <p className="text-sm text-slate-500">Loading...</p>
                ) : announcements.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No announcements yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {announcements.map((announcement) => (
                      <li
                        key={announcement.id}
                        className="border border-slate-200 rounded-lg px-3 py-2"
                      >
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-medium text-sm text-slate-900">
                              {announcement.title}
                            </p>
                            {announcement.body && (
                              <p className="text-sm text-slate-600 whitespace-pre-line">
                                {announcement.body}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {formatDateTime(announcement.created_at)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'events' && (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Events
                  </h3>
                  {isOwner(selectedGroup) && (
                    <span className="text-xs text-slate-500">
                      Only you can add events
                    </span>
                  )}
                </div>

                {isOwner(selectedGroup) && (
                  <form onSubmit={handleCreateEvent} className="grid md:grid-cols-3 gap-3 mb-4">
                    <input
                      type="text"
                      placeholder="Name"
                      value={newEvent.name}
                      onChange={(event) =>
                        setNewEvent({ ...newEvent, name: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Location"
                      value={newEvent.location}
                      onChange={(event) =>
                        setNewEvent({ ...newEvent, location: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="datetime-local"
                      placeholder="Start time"
                      value={newEvent.start_time}
                      onChange={(event) =>
                        setNewEvent({ ...newEvent, start_time: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="datetime-local"
                      placeholder="End time"
                      value={newEvent.end_time}
                      onChange={(event) =>
                        setNewEvent({ ...newEvent, end_time: event.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <textarea
                      placeholder="Description (optional)"
                      value={newEvent.description}
                      onChange={(event) =>
                        setNewEvent({
                          ...newEvent,
                          description: event.target.value,
                        })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm md:col-span-2"
                      rows={2}
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800"
                    >
                      Add Event
                    </button>
                  </form>
                )}

                {contentLoading ? (
                  <p className="text-sm text-slate-500">Loading...</p>
                ) : events.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No events planned yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {events.map((eventItem) => (
                      <li
                        key={eventItem.id}
                        className="border border-slate-200 rounded-lg px-3 py-2"
                      >
                        <div className="flex justify-between gap-3">
                          <div>
                            <p className="font-medium text-sm text-slate-900">
                              {eventItem.name}
                            </p>
                            {eventItem.location && (
                              <p className="text-xs text-slate-500">
                                {eventItem.location}
                              </p>
                            )}
                            <div className="mt-1 text-xs text-slate-500 space-y-1">
                              {eventItem.start_time && (
                                <p>
                                  Starts: {formatDateTime(eventItem.start_time)}
                                </p>
                              )}
                              {eventItem.end_time && (
                                <p>Ends: {formatDateTime(eventItem.end_time)}</p>
                              )}
                            </div>
                            {eventItem.description && (
                              <p className="mt-1 text-sm text-slate-600">
                                {eventItem.description}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {formatDateTime(eventItem.created_at)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-slate-900 mb-4">
              Create Mentorship Group
            </h3>
            <form onSubmit={createGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Group Name
                </label>
                <input
                  type="text"
                  value={newGroup.name}
                  onChange={(e) =>
                    setNewGroup({ ...newGroup, name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description
                </label>
                <textarea
                  value={newGroup.description}
                  onChange={(e) =>
                    setNewGroup({ ...newGroup, description: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Maximum Members
                </label>
                <input
                  type="number"
                  value={newGroup.max_members}
                  onChange={(e) =>
                    setNewGroup({
                      ...newGroup,
                      max_members: parseInt(e.target.value) || 10,
                    })
                  }
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  min="2"
                  max="50"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
