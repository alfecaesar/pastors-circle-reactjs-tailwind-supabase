import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, User, Send } from 'lucide-react';

interface Reply {
  id: string;
  content: string;
  created_at: string;
  author?: {
    full_name: string;
    photo_url: string | null;
  };
}

interface PostDetailProps {
  postId: string;
  onBack: () => void;
}

export default function PostDetail({ postId, onBack }: PostDetailProps) {
  const { user } = useAuth();
  const [post, setPost] = useState<any>(null);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadPostAndReplies();
  }, [postId]);

  const loadPostAndReplies = async () => {
    setLoading(true);

    const { data: postData } = await supabase
      .from('forum_posts')
      .select('*')
      .eq('id', postId)
      .single();

    if (postData) {
      const { data: authorProfile } = await supabase
        .from('pastor_profiles')
        .select('full_name, photo_url')
        .eq('id', postData.author_id)
        .maybeSingle();

      setPost({
        ...postData,
        author: authorProfile || { full_name: 'Anonymous', photo_url: null },
      });
    }

    const { data: repliesData } = await supabase
      .from('forum_replies')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true });

    if (repliesData) {
      const repliesWithAuthors = await Promise.all(
        repliesData.map(async (reply) => {
          const { data: profile } = await supabase
            .from('pastor_profiles')
            .select('full_name, photo_url')
            .eq('id', reply.author_id)
            .maybeSingle();

          return {
            ...reply,
            author: profile || { full_name: 'Anonymous', photo_url: null },
          };
        })
      );
      setReplies(repliesWithAuthors);
    }

    setLoading(false);
  };

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !replyContent.trim()) return;

    setSubmitting(true);

    const { error } = await supabase.from('forum_replies').insert({
      post_id: postId,
      author_id: user.id,
      content: replyContent,
    });

    if (!error) {
      setReplyContent('');
      loadPostAndReplies();
    }

    setSubmitting(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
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

  if (!post) {
    return <div>Post not found</div>;
  }

  return (
    <div>
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-6 transition"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <div className="flex gap-4 mb-4">
          {post.author?.photo_url ? (
            <img
              src={post.author.photo_url}
              alt={post.author.full_name}
              className="w-12 h-12 rounded-full object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center">
              <User className="w-6 h-6 text-slate-500" />
            </div>
          )}

          <div className="flex-1">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              {post.title}
            </h2>
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <span className="font-medium">{post.author?.full_name}</span>
              <span>•</span>
              <span>{formatDate(post.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="prose max-w-none text-slate-700">
          <p className="whitespace-pre-wrap">{post.content}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">
          {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
        </h3>

        <form onSubmit={submitReply} className="mb-6">
          <textarea
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            placeholder="Write your reply..."
            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none resize-none"
            rows={3}
          />
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting || !replyContent.trim()}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" />
              Reply
            </button>
          </div>
        </form>

        <div className="space-y-4">
          {replies.map((reply) => (
            <div key={reply.id} className="flex gap-3 pb-4 border-b border-slate-100 last:border-0">
              {reply.author?.photo_url ? (
                <img
                  src={reply.author.photo_url}
                  alt={reply.author.full_name}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0">
                  <User className="w-5 h-5 text-slate-500" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-slate-900">
                    {reply.author?.full_name}
                  </span>
                  <span className="text-sm text-slate-500">
                    {formatDate(reply.created_at)}
                  </span>
                </div>
                <p className="text-slate-700 whitespace-pre-wrap">
                  {reply.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
