'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../../providers/AuthProvider';
import EnhancedBlogPostEditor from '../../components/EnhancedBlogPostEditor';
import BlogSidebar from '../../components/BlogSidebar';
import Link from 'next/link';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export default function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = useAuth();
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [postId, setPostId] = useState<string>('');

  useEffect(() => {
    // Resolve the params promise
    params.then((resolvedParams) => {
      setPostId(resolvedParams.id);
    });
  }, [params]);

  useEffect(() => {
    if (postId) {
      loadPost();
    }
  }, [postId]);

  const loadPost = async () => {
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        setError('No access token found');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/blog/posts/${postId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setPost(data);
      } else {
        setError('Failed to load post');
      }
    } catch (err) {
      setError('Failed to load post');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = () => {
    // Redirect to posts page after saving
    window.location.href = '/posts';
  };

  const handleCancel = () => {
    // Redirect to posts page
    window.location.href = '/posts';
  };

  if (loading) {
    return (
      <BlogSidebar>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
        </div>
      </BlogSidebar>
    );
  }

  if (error || !post) {
    return (
      <BlogSidebar>
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-4">Post Not Found</h2>
            <p className="text-slate-400 mb-6">The post you're looking for doesn't exist or you don't have permission to edit it.</p>
            <Link
              href="/posts"
              className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:from-emerald-600 hover:to-teal-700 font-medium transition-all duration-200"
            >
              Back to Posts
            </Link>
          </div>
        </div>
      </BlogSidebar>
    );
  }

  return (
    <BlogSidebar>
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Edit Post</h1>
              <p className="text-slate-400">Update your blog post content</p>
            </div>
            <Link
              href="/posts"
              className="px-6 py-3 border border-slate-500 text-slate-300 rounded-xl hover:bg-slate-700 hover:text-white font-medium transition-all duration-200 hover:border-slate-400"
            >
              Back to Posts
            </Link>
          </div>

          {/* Editor */}
          <EnhancedBlogPostEditor 
            user={user} 
            post={post}
            onSave={handleSave} 
            onCancel={handleCancel} 
          />
        </div>
      </div>
    </BlogSidebar>
  );
}