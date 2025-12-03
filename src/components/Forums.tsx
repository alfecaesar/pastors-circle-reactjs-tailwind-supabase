import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { MessageSquare, Lock, Globe, Plus, ArrowRight } from 'lucide-react';

interface Forum {
  id: string;
  title: string;
  description: string | null;
  is_private: boolean;
  created_at: string;
}

interface ForumsProps {
  onSelectForum: (forumId: string) => void;
}

export default function Forums({ onSelectForum }: ForumsProps) {
  const { user } = useAuth();
  const [forums, setForums] = useState<Forum[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newForum, setNewForum] = useState({
    title: '',
    description: '',
    is_private: false,
  });

  useEffect(() => {
    loadForums();
  }, []);

  const loadForums = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('forums')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setForums(data);
    }
    setLoading(false);
  };

  const createForum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const { data, error } = await supabase
      .from('forums')
      .insert({
        ...newForum,
        created_by: user.id,
      })
      .select()
      .single();

    if (!error && data) {
      if (newForum.is_private) {
        await supabase.from('forum_members').insert({
          forum_id: data.id,
          user_id: user.id,
          role: 'admin',
        });
      }
      setShowCreateModal(false);
      setNewForum({ title: '', description: '', is_private: false });
      loadForums();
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
          <h2 className="text-2xl font-bold text-slate-900">Forums</h2>
          <p className="text-slate-600 mt-1">
            Join discussions and share insights
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition"
        >
          <Plus className="w-5 h-5" />
          Create Forum
        </button>
      </div>

      {forums.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200">
          <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <p className="text-slate-600">No forums yet. Create the first one!</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {forums.map((forum) => (
            <div
              key={forum.id}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition cursor-pointer"
              onClick={() => onSelectForum(forum.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-slate-900">
                      {forum.title}
                    </h3>
                    {forum.is_private ? (
                      <Lock className="w-4 h-4 text-slate-500" />
                    ) : (
                      <Globe className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                  {forum.description && (
                    <p className="text-slate-600 text-sm">{forum.description}</p>
                  )}
                </div>
                <ArrowRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-slate-900 mb-4">
              Create New Forum
            </h3>
            <form onSubmit={createForum} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  value={newForum.title}
                  onChange={(e) =>
                    setNewForum({ ...newForum, title: e.target.value })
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
                  value={newForum.description}
                  onChange={(e) =>
                    setNewForum({ ...newForum, description: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  rows={3}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_private"
                  checked={newForum.is_private}
                  onChange={(e) =>
                    setNewForum({ ...newForum, is_private: e.target.checked })
                  }
                  className="w-4 h-4 text-slate-900 border-slate-300 rounded focus:ring-slate-900"
                />
                <label htmlFor="is_private" className="text-sm text-slate-700">
                  Private forum (members only)
                </label>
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
