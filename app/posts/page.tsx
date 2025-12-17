'use client';

import { useState, useEffect } from 'react';
import Cookies from 'js-cookie';
import { useAuth } from '../providers/AuthProvider';
import BlogPostsList from '../components/BlogPostsList';
import BlogSidebar from '../components/BlogSidebar';
import Link from 'next/link';

export default function PostsPage() {
  const { user } = useAuth();

  return (
    <BlogSidebar>
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Blog Posts</h1>
              <p className="text-slate-400">Manage your blog posts and content</p>
            </div>
            <Link
              href="/create"
              className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:from-emerald-600 hover:to-teal-700 font-medium transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Create New Post
            </Link>
          </div>

          {/* Posts List */}
          <BlogPostsList 
            user={user}
            onEditPost={(post) => {
              window.location.href = `/edit/${post.id}`;
            }}
          />
        </div>
      </div>
    </BlogSidebar>
  );
}
