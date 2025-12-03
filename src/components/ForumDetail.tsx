import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Plus, MessageCircle, User } from 'lucide-react';

interface Post {
  id: string;
  title: string;
  content: string;
  created_at: string;
  author_id: string;
  author?: {
    full_name: string;
    photo_url: string | null;
  };
  reply_count?: number;
}

interface ForumDetailProps {
  forumId: string;
  onBack: () => void;
  onSelectPost: (postId: string) => void;
}

export default function ForumDetail({ forumId, onBack, onSelectPost }: ForumDetailProps) {
  const { user } = useAuth();
  const [forum, setForum] = useState<any>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPost, setNewPost] = useState({ title: '', content: '' });

  useEffect(() => {
    loadForumAndPosts();
  }, [forumId]);

  const loadForumAndPosts = async () => {
    setLoading(true);

    const { data: forumData } = await supabase
      .from('forums')
      .select('*')
      .eq('id', forumId)
      .single();

    if (forumData) {
      setForum(forumData);
    }

    const { data: postsData } = await supabase
      .from('forum_posts')
      .select('*')
      .eq('forum_id', forumId)
      .order('created_at', { ascending: false });

    if (postsData) {
      const postsWithAuthors = await Promise.all(
        postsData.map(async (post) => {
          const { data: profile } = await supabase
            .from('pastor_profiles')
            .select('full_name, photo_url')
            .eq('id', post.author_id)
            .maybeSingle();

          const { count } = await supabase
            .from('forum_replies')
            .select('*', { count: 'exact', head: true })
            .eq('post_id', post.id);

          return {
            ...post,
            author: profile || { full_name: 'Anonymous', photo_url: null },
            reply_count: count || 0,
          };
        })
      );
      setPosts(postsWithAuthors);
    }

    setLoading(false);
  };

  const createPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const { error } = await supabase.from('forum_posts').insert({
      forum_id: forumId,
      author_id: user.id,
      ...newPost,
    });

    if (!error) {
      setShowCreatePost(false);
      setNewPost({ title: '', content: '' });
      loadForumAndPosts();
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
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
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6 transition"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Forums
      </button>

      {forum && (
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {forum.title}
          </h2>
          {forum.description && (
            <p className="text-slate-600">{forum.description}</p>
          )}
        </div>
      )}

      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-slate-900">Discussions</h3>
        <button
          onClick={() => setShowCreatePost(true)}
          className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition"
        >
          <Plus className="w-5 h-5" />
          New Post
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="text-center py-12 bg-slate-50 rounded-xl border border-slate-200">
          <MessageCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <p className="text-slate-600">No posts yet. Start the conversation!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition cursor-pointer"
              onClick={() => onSelectPost(post.id)}
            >
              <div className="flex gap-4">
                {post.author?.photo_url ? (
                  <img
                    src={post.author.photo_url}
                    alt={post.author.full_name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                    <User className="w-5 h-5 text-slate-500" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <h4 className="text-lg font-semibold text-slate-900 mb-1">
                    {post.title}
                  </h4>
                  <div className="flex items-center gap-3 text-sm text-slate-600 mb-2">
                    <span>{post.author?.full_name}</span>
                    <span>•</span>
                    <span>{formatDate(post.created_at)}</span>
                  </div>
                  <p className="text-slate-700 line-clamp-2">{post.content}</p>
                  <div className="flex items-center gap-2 mt-3 text-sm text-slate-600">
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {post.reply_count} {post.reply_count === 1 ? 'reply' : 'replies'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreatePost && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6">
            <h3 className="text-xl font-bold text-slate-900 mb-4">
              Create New Post
            </h3>
            <form onSubmit={createPost} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  value={newPost.title}
                  onChange={(e) =>
                    setNewPost({ ...newPost, title: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Content
                </label>
                <textarea
                  value={newPost.content}
                  onChange={(e) =>
                    setNewPost({ ...newPost, content: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  rows={8}
                  required
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreatePost(false)}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
                >
                  Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
