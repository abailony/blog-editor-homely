'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import clsx from 'clsx';
import Cookies from 'js-cookie';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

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

interface BlogPostsListProps {
  onEditPost: (post: BlogPost) => void;
  user?: any; // User object from AuthProvider
}

export default function BlogPostsList({ onEditPost, user }: BlogPostsListProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'draft' | 'published' | 'archived'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Only fetch posts if user is authenticated
    if (user && user.accessible_tenants && user.accessible_tenants.length > 0) {
      fetchPosts();
    } else {
      setLoading(false);
    }
  }, [filter, user]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        setError('No access token found');
        return;
      }

      // Get tenant_id from user context
      const tenantId = user?.accessible_tenants?.[0]?.tenant_id;
      if (!tenantId) {
        setError('No tenant access found. Please contact your administrator.');
        return;
      }

      const params = new URLSearchParams({
        tenant_id: tenantId,
        limit: '50',
        offset: '0'
      });

      if (filter !== 'all') {
        params.append('status_filter', filter);
      }

      const response = await fetch(`${API_BASE_URL}/blog/posts?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Transform the API response to match our interface
        const transformedPosts: BlogPost[] = data.map((post: any) => ({
          id: post.id,
          title: post.title,
          content: post.content || '',
          excerpt: post.excerpt,
          slug: post.slug,
          status: post.status,
          author_name: post.author_name || 'Unknown Author',
          created_at: post.created_at,
          published_at: post.published_at,
          view_count: post.view_count || 0,
          categories: post.categories || [],
          tags: post.tags || []
        }));
        
        setPosts(transformedPosts);
        setError('');
      } else {
        setError('Failed to fetch blog posts');
        console.error('Failed to fetch posts:', response.statusText);
      }
    } catch (err) {
      setError('Failed to fetch blog posts');
      console.error('Error fetching posts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        const token = Cookies.get('blog_access_token');
        if (!token) {
          setError('No access token found');
          return;
        }

        console.log('Deleting post:', postId);

        const response = await fetch(`${API_BASE_URL}/blog/posts/${postId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          // Remove from local state only after successful API call
          setPosts(posts.filter(post => post.id !== postId));
          console.log('Post deleted successfully');
        } else {
          const error = await response.json();
          console.error('Failed to delete post:', error);
          setError('Failed to delete post. Please try again.');
        }
      } catch (err) {
        console.error('Error deleting post:', err);
        setError('Failed to delete post. Please try again.');
      }
    }
  };

  const handleToggleStatus = async (postId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'published' ? 'draft' : 'published';
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        setError('No access token found');
        return;
      }

      console.log('Toggling status for post:', postId, 'to', newStatus);

      const response = await fetch(`${API_BASE_URL}/blog/posts/${postId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      if (response.ok) {
        // Update local state only after successful API call
        setPosts(posts.map(post => 
          post.id === postId 
            ? { ...post, status: newStatus as any, published_at: newStatus === 'published' ? new Date().toISOString() : undefined }
            : post
        ));
        console.log('Post status updated successfully');
      } else {
        const error = await response.json();
        console.error('Failed to update post status:', error);
        setError('Failed to update post status. Please try again.');
      }
    } catch (err) {
      console.error('Error updating post status:', err);
      setError('Failed to update post status. Please try again.');
    }
  };

  const filteredPosts = posts.filter(post =>
    post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.excerpt?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.author_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30', label: 'Draft' },
      published: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30', label: 'Published' },
      archived: { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30', label: 'Archived' },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig];
    return (
      <span className={clsx('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border', config.bg, config.text, config.border)}>
        {config.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#47B6C5]"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 p-6">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Blog Posts</h1>
              <p className="text-gray-400">Manage all your blog content</p>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/20 border border-red-500/30 rounded-lg p-4 mb-6">
              <p className="text-red-400">{error}</p>
            </div>
          )}

          {/* Filters and Search */}
          <div className="bg-gray-900/50 rounded-lg border border-gray-600 p-4 mb-6">
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4">
              {/* Status Filter */}
              <div>
                <label htmlFor="status-filter" className="block text-sm font-medium text-gray-300 mb-1">
                  Filter by Status
                </label>
                <select
                  id="status-filter"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as any)}
                  className="block w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white focus:outline-none focus:ring-[#47B6C5] focus:border-[#47B6C5]"
                >
                  <option value="all">All Posts</option>
                  <option value="published">Published</option>
                  <option value="draft">Drafts</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              {/* Search */}
              <div className="flex-1">
                <label htmlFor="search" className="block text-sm font-medium text-gray-300 mb-1">
                  Search Posts
                </label>
                <input
                  type="text"
                  id="search"
                  placeholder="Search by title, content, or author..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white placeholder-gray-400 focus:outline-none focus:ring-[#47B6C5] focus:border-[#47B6C5]"
                />
              </div>
            </div>
          </div>

          {/* Posts Table */}
          <div className="bg-gray-900/30 rounded-lg border border-gray-600 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-700">
                <thead className="bg-gray-800/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Post
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Author
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Views
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-transparent divide-y divide-gray-600">
                  {filteredPosts.map((post) => (
                    <tr key={post.id} className="hover:bg-gray-800/30">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="max-w-xs">
                          <div className="text-sm font-medium text-white truncate">
                            {post.title}
                          </div>
                          {post.excerpt && (
                            <div className="text-sm text-gray-400 truncate">
                              {post.excerpt}
                            </div>
                          )}
                          <div className="text-xs text-gray-500">
                            /{post.slug}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(post.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                        {post.author_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                        {post.view_count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                        <div>
                          Created: {format(new Date(post.created_at), 'MMM d, yyyy')}
                        </div>
                        {post.published_at && (
                          <div>
                            Published: {format(new Date(post.published_at), 'MMM d, yyyy')}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                        <button
                          onClick={() => onEditPost(post)}
                          className="text-[#47B6C5] hover:text-[#47B6C5]/80 font-medium"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleToggleStatus(post.id, post.status)}
                          className={clsx(
                            'font-medium',
                            post.status === 'published'
                              ? 'text-yellow-400 hover:text-yellow-300'
                              : 'text-green-400 hover:text-green-300'
                          )}
                        >
                          {post.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="text-red-400 hover:text-red-300 font-medium"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredPosts.length === 0 && (
              <div className="text-center py-12">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-white">No posts found</h3>
                <p className="mt-1 text-sm text-gray-400">
                  {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new blog post.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
