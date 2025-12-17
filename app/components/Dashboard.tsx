'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../providers/AuthProvider';
import BlogPostsList from './BlogPostsList';
import BlogPostEditor from './BlogPostEditor';
import EnhancedBlogPostEditor from './EnhancedBlogPostEditor';
import CategoriesManager from './CategoriesManager';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import {
  IconArrowLeft,
  IconSettings,
  IconUserBolt,
  IconPlus,
  IconFileText,
  IconTags,
} from "@tabler/icons-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import Cookies from 'js-cookie';

type ActiveView = 'dashboard' | 'posts' | 'create' | 'edit' | 'categories' | 'settings';

interface BlogPost {
  id: string;
  title: string;
  content: string;
  excerpt?: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  author_name: string;
  created_at: string;
  published_at?: string;
  view_count: number;
  categories: string[];
  tags: string[];
}

// Logo Components
export const Logo = () => {
  return (
    <a
      href="#"
      className="relative z-20 flex items-center space-x-2 py-1 text-sm font-normal text-white"
    >
      <div className="h-5 w-6 shrink-0 rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-[#47B6C5]" />
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="font-medium whitespace-pre text-white"
        style={{ 
          fontFamily: 'var(--font-chewy), cursive',
          fontSize: '1.5rem'
        }}
      >
        Homely
      </motion.span>
    </a>
  );
};

export const LogoIcon = () => {
  return (
    <a
      href="#"
      className="relative z-20 flex items-center space-x-2 py-1 text-sm font-normal text-white"
    >
      <div className="h-5 w-6 shrink-0 rounded-tl-lg rounded-tr-sm rounded-br-lg rounded-bl-sm bg-[#47B6C5]" />
    </a>
  );
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState({
    totalPosts: 0,
    publishedPosts: 0,
    draftPosts: 0,
    totalViews: 0,
  });

  useEffect(() => {
    // Only fetch stats if user is authenticated
    if (user && user.accessible_tenants && user.accessible_tenants.length > 0) {
      fetchStats();
    }
  }, [user]);

  const fetchStats = async () => {
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        console.error('No access token found');
        return;
      }

      const response = await fetch('https://v2npc27byn.us-east-1.awsapprunner.com/api/v1/blog/stats', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats({
          totalPosts: data.total_posts || 0,
          publishedPosts: data.published_posts || 0,
          draftPosts: data.draft_posts || 0,
          totalViews: data.total_views || 0,
        });
      } else {
        console.error('Failed to fetch stats:', response.statusText);
        // Fallback to zero stats
        setStats({
          totalPosts: 0,
          publishedPosts: 0,
          draftPosts: 0,
          totalViews: 0,
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Fallback to zero stats
      setStats({
        totalPosts: 0,
        publishedPosts: 0,
        draftPosts: 0,
        totalViews: 0,
      });
    }
  };

  const handleNavigation = (view: ActiveView) => {
    setActiveView(view);
    setSelectedPost(null);
  };

  const handleEditPost = (post: BlogPost) => {
    setSelectedPost(post);
    setActiveView('edit');
  };

  const handlePostSaved = () => {
    setActiveView('posts');
    setSelectedPost(null);
    // Refresh stats
    fetchStats();
  };

  const links = [
    {
      label: "Dashboard",
      href: "#",
      icon: (
        <IconFileText className="h-5 w-5 shrink-0 text-white" />
      ),
    },
    {
      label: "Add Post",
      href: "#",
      icon: (
        <IconPlus className="h-5 w-5 shrink-0 text-white" />
      ),
    },
    {
      label: "View Posts",
      href: "#",
      icon: (
        <IconFileText className="h-5 w-5 shrink-0 text-white" />
      ),
    },
    {
      label: "Categories",
      href: "#",
      icon: (
        <IconTags className="h-5 w-5 shrink-0 text-white" />
      ),
    },
    {
      label: "Settings",
      href: "#",
      icon: (
        <IconSettings className="h-5 w-5 shrink-0 text-white" />
      ),
    },
    {
      label: "Logout",
      href: "#",
      icon: (
        <IconArrowLeft className="h-5 w-5 shrink-0 text-white" />
      ),
    },
  ];

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <div className="h-full flex flex-col">
            <div className="flex-1 p-6">
              <div className="max-w-6xl mx-auto">
                {/* Welcome Header */}
                <div className="mb-8">
                  <h1 className="text-3xl font-bold text-white mb-2">
                    Welcome back, {user?.full_name || 'Blog Editor'}
                  </h1>
                  <p className="text-gray-400">
                    Manage your blog content and track performance
                  </p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                  <div className="bg-gray-900/30 rounded-lg p-6 border border-gray-600">
                    <div className="flex items-center">
                      <div className="p-2 bg-gray-700 rounded-lg">
                        <svg className="h-6 w-6 text-[#47B6C5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-400">Total Posts</p>
                        <p className="text-2xl font-bold text-white">{stats.totalPosts}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-900/30 rounded-lg p-6 border border-gray-600">
                    <div className="flex items-center">
                      <div className="p-2 bg-gray-700 rounded-lg">
                        <svg className="h-6 w-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-400">Published</p>
                        <p className="text-2xl font-bold text-white">{stats.publishedPosts}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-900/30 rounded-lg p-6 border border-gray-600">
                    <div className="flex items-center">
                      <div className="p-2 bg-gray-700 rounded-lg">
                        <svg className="h-6 w-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-400">Drafts</p>
                        <p className="text-2xl font-bold text-white">{stats.draftPosts}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-900/30 rounded-lg p-6 border border-gray-600">
                    <div className="flex items-center">
                      <div className="p-2 bg-gray-700 rounded-lg">
                        <svg className="h-6 w-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-400">Total Views</p>
                        <p className="text-2xl font-bold text-white">{stats.totalViews}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-gray-900/30 rounded-lg p-6 border border-gray-600">
                  <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button
                      onClick={() => setActiveView('create')}
                      className="flex items-center p-4 border border-gray-500 rounded-lg hover:bg-gray-800/30 transition-colors"
                    >
                      <svg className="h-8 w-8 text-[#47B6C5] mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      <div className="text-left">
                        <p className="font-medium text-white">Create New Post</p>
                        <p className="text-sm text-gray-400">Start writing a new blog post</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveView('posts')}
                      className="flex items-center p-4 border border-gray-500 rounded-lg hover:bg-gray-800/30 transition-colors"
                    >
                      <svg className="h-8 w-8 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <div className="text-left">
                        <p className="font-medium text-white">Manage Posts</p>
                        <p className="text-sm text-gray-400">Edit and organize your content</p>
                      </div>
                    </button>

                    <button
                      onClick={() => setActiveView('categories')}
                      className="flex items-center p-4 border border-gray-500 rounded-lg hover:bg-gray-800/30 transition-colors"
                    >
                      <svg className="h-8 w-8 text-purple-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                      <div className="text-left">
                        <p className="font-medium text-white">Categories & Tags</p>
                        <p className="text-sm text-gray-400">Organize your content</p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'posts':
        return <BlogPostsList onEditPost={handleEditPost} user={user} />;

      case 'create':
        return <EnhancedBlogPostEditor user={user} onSave={handlePostSaved} onCancel={() => setActiveView('dashboard')} />;

      case 'edit':
        return <EnhancedBlogPostEditor user={user} post={selectedPost || undefined} onSave={handlePostSaved} onCancel={() => setActiveView('posts')} />;

      case 'categories':
        return <CategoriesManager />;

      default:
        return <div>Feature coming soon...</div>;
    }
  };

  return (
    <div className="h-screen bg-black text-white flex overflow-hidden">
      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody className="justify-between gap-10 bg-black border-r border-gray-800 h-full">
          <div className="flex flex-1 flex-col overflow-x-hidden overflow-y-auto">
            {open ? <Logo /> : <LogoIcon />}
            <div className="mt-8 flex flex-col gap-2">
              {links.map((link, idx) => (
                <SidebarLink 
                  key={idx} 
                  link={{
                    ...link,
                    onClick: () => {
                      if (link.label === "Dashboard") setActiveView('dashboard');
                      else if (link.label === "Add Post") setActiveView('create');
                      else if (link.label === "View Posts") setActiveView('posts');
                      else if (link.label === "Categories") setActiveView('categories');
                      else if (link.label === "Logout") logout();
                    }
                  }} 
                  className={`px-3 py-2 rounded-lg transition-all duration-200 [&_span]:!text-white [&_span]:hover:!text-white ${
                    link.label === "Dashboard" ? "text-blue-300 hover:text-blue-200 hover:bg-blue-500/10 hover:border-blue-500/30" :
                    link.label === "Add Post" ? "text-green-300 hover:text-green-200 hover:bg-green-500/10 hover:border-green-500/30" :
                    link.label === "View Posts" ? "text-purple-300 hover:text-purple-200 hover:bg-purple-500/10 hover:border-purple-500/30" :
                    link.label === "Categories" ? "text-yellow-300 hover:text-yellow-200 hover:bg-yellow-500/10 hover:border-yellow-500/30" :
                    link.label === "Settings" ? "text-gray-300 hover:text-gray-200 hover:bg-gray-500/10 hover:border-gray-500/30" :
                    link.label === "Logout" ? "text-red-300 hover:text-red-200 hover:bg-red-500/10 hover:border-red-500/30" : "text-white"
                  } border border-transparent hover:border-opacity-30`}
                />
              ))}
            </div>
          </div>
          <div>
            <SidebarLink
              link={{
                label: user?.full_name || "Blog Editor",
                href: "#",
                icon: (
                  <div className="w-7 h-7 shrink-0 rounded-full bg-[#47B6C5] flex items-center justify-center">
                    <span className="text-black text-sm font-bold">
                      {user?.full_name?.charAt(0) || user?.email?.charAt(0) || 'D'}
                    </span>
                  </div>
                ),
              }}
              className="text-cyan-300 hover:text-cyan-200 hover:bg-cyan-500/10 hover:border-cyan-500/30 px-3 py-2 rounded-lg transition-all duration-200 border border-transparent hover:border-opacity-30 [&_span]:!text-cyan-300 [&_span]:hover:!text-cyan-200"
            />
          </div>
        </SidebarBody>
      </Sidebar>
      <div className="flex flex-1 overflow-hidden">
        <div className="flex h-full w-full flex-1 flex-col bg-black overflow-auto">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}