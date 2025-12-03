import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Users, Plus, UserCheck, ArrowRight } from 'lucide-react';

interface MentorshipGroup {
  id: string;
  name: string;
  description: string | null;
  max_members: number;
  created_at: string;
  member_count?: number;
  is_member?: boolean;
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-slate-900"></div>
      </div>
    );
  }

  return (
    <div>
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
                    className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg font-medium"
                    disabled
                  >
                    <UserCheck className="w-4 h-4" />
                    Joined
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
