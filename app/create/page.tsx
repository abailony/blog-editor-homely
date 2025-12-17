'use client';

import { useAuth } from '../providers/AuthProvider';
import EnhancedBlogPostEditor from '../components/EnhancedBlogPostEditor';
import BlogSidebar from '../components/BlogSidebar';
import Link from 'next/link';

export default function CreatePostPage() {
  const { user } = useAuth();

  const handleSave = () => {
    // Redirect to posts page after saving
    window.location.href = '/posts';
  };

  const handleCancel = () => {
    // Redirect to posts page
    window.location.href = '/posts';
  };

  return (
    <BlogSidebar>
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Create New Post</h1>
              <p className="text-slate-400">Write and publish your new blog post</p>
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
            onSave={handleSave} 
            onCancel={handleCancel} 
          />
        </div>
      </div>
    </BlogSidebar>
  );
}
