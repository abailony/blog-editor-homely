'use client';

import { useAuth } from '../providers/AuthProvider';
import clsx from 'clsx';

type ActiveView = 'dashboard' | 'posts' | 'create' | 'edit' | 'categories' | 'settings';

interface NavigationProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
}

export default function Navigation({ activeView, onNavigate }: NavigationProps) {
  const { user, logout } = useAuth();

  const menuItems = [
    {
      id: 'dashboard' as ActiveView,
      name: 'Dashboard',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5a2 2 0 012-2h4a2 2 0 012 2v6H8V5z" />
        </svg>
      ),
    },
    {
      id: 'posts' as ActiveView,
      name: 'All Posts',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
    },
    {
      id: 'create' as ActiveView,
      name: 'New Post',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      ),
    },
    {
      id: 'categories' as ActiveView,
      name: 'Categories & Tags',
      icon: (
        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="w-64 bg-gray-900 shadow-lg">
      {/* Header */}
      <div className="p-6 border-b border-gray-700">
        <div className="flex items-center">
          <h1 className="text-2xl font-bold text-cyan-400" style={{ 
            fontFamily: 'system-ui, -apple-system, sans-serif',
            textShadow: '0 0 10px rgba(34, 211, 238, 0.3)'
          }}>
            Homely
          </h1>
        </div>
        <p className="text-sm text-gray-400 mt-1">Demo Platform</p>
      </div>

      {/* BLOG MANAGEMENT Section */}
      <div className="p-4 border-b border-gray-700">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          BLOG MANAGEMENT
        </h3>
        <div className="space-y-2">
          <button
            onClick={() => onNavigate('create')}
            className="w-full flex items-center px-3 py-2 text-sm text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <svg className="h-4 w-4 mr-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            + Add Post
          </button>
          <button
            onClick={() => onNavigate('posts')}
            className="w-full flex items-center px-3 py-2 text-sm text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <svg className="h-4 w-4 mr-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            View Posts
          </button>
        </div>
      </div>

      {/* CONTENT SESSIONS Section */}
      <div className="p-4 border-b border-gray-700">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
          CONTENT SESSIONS
        </h3>
        <p className="text-xs text-gray-500 mb-3">6/10 sessions available</p>
        
        {/* Active New Post Button */}
        <button
          onClick={() => onNavigate('create')}
          className="w-full flex items-center px-3 py-2 text-sm bg-gray-800 text-cyan-400 rounded-lg mb-3"
        >
          <svg className="h-4 w-4 mr-3 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          + New Post Session
        </button>

        {/* Recent Sessions */}
        <div className="space-y-1">
          {[
            'Content Draft',
            'Blog Post Damascus Inqui...',
            'Blog Post Inquiry',
            'Content Draft',
            'Post Inquiry',
            'New Post Session'
          ].map((session, index) => (
            <button
              key={index}
              onClick={() => onNavigate('posts')}
              className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            >
              {session}
            </button>
          ))}
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-t border-gray-700 mt-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-cyan-400 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-gray-900">
                {user?.full_name?.charAt(0) || user?.email?.charAt(0) || 'D'}
              </span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-300">
                {user?.full_name || 'Demo User'}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
