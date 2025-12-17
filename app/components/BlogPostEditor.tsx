'use client';

import { useState, useEffect, useCallback } from 'react';
import Cookies from 'js-cookie';

interface BlogPost {
  id: string;
  title: string;
  content: string;
  excerpt?: string;
  slug?: string;
  status: 'draft' | 'published' | 'archived';
}

interface BlogPostEditorProps {
  user?: any;
  post?: BlogPost | null;
  onSave: () => void;
  onCancel: () => void;
}

export default function BlogPostEditor({ user, post, onSave, onCancel }: BlogPostEditorProps) {
  const [title, setTitle] = useState(post?.title || '');
  const [content, setContent] = useState(post?.content || '');
  const [excerpt, setExcerpt] = useState(post?.excerpt || '');
  const [slug, setSlug] = useState(post?.slug || '');
  const [status, setStatus] = useState<'draft' | 'published'>(
    post?.status === 'archived' ? 'draft' : (post?.status || 'draft')
  );
  const [saving, setSaving] = useState(false);
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  useEffect(() => {
    if (title && !slug && !post) {
      // Auto-generate slug from title
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .trim();
      setSlug(generatedSlug);
    }
  }, [title, post]);

  // Debounced slug checking
  const checkSlugAvailability = useCallback(async (slugToCheck: string) => {
    if (!slugToCheck || slugToCheck.length < 3) {
      setSlugStatus('idle');
      return;
    }

    setSlugStatus('checking');
    
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        setSlugStatus('idle');
        return;
      }

      const params = new URLSearchParams({
        slug: slugToCheck,
      });

      // Exclude current post when editing
      if (post?.id) {
        params.append('exclude_post_id', post.id);
      }

      const response = await fetch(`https://v2npc27byn.us-east-1.awsapprunner.com/api/v1/blog/check-slug?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSlugStatus(data.available ? 'available' : 'taken');
      } else {
        setSlugStatus('idle');
      }
    } catch (error) {
      console.error('Error checking slug:', error);
      setSlugStatus('idle');
    }
  }, [post?.id]);

  // Debounce slug checking
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (slug) {
        checkSlugAvailability(slug);
      }
    }, 500); // 500ms delay

    return () => clearTimeout(timeoutId);
  }, [slug, checkSlugAvailability]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        console.error('No access token found');
        return;
      }

      // Get tenant_id from user context
      const tenantId = user?.accessible_tenants?.[0]?.tenant_id;
      if (!tenantId) {
        console.error('No tenant access found');
        alert('Error: No tenant access found. Please contact your administrator.');
        return;
      }

      const postData = {
        tenant_id: tenantId,
        title: title.trim(),
        content: content.trim(),
        excerpt: excerpt.trim() || null,
        slug: slug.trim(),
        status: status,
        meta_description: excerpt.trim() || null,
        meta_keywords: [],
        category_ids: [],
        tag_ids: []
      };

      // Determine if we're creating or updating
      const isEditing = !!post?.id;
      const url = isEditing 
        ? `https://v2npc27byn.us-east-1.awsapprunner.com/api/v1/blog/posts/${post.id}`
        : 'https://v2npc27byn.us-east-1.awsapprunner.com/api/v1/blog/posts';
      
      const method = isEditing ? 'PUT' : 'POST';
      
      console.log(`${isEditing ? 'Updating' : 'Creating'} blog post with data:`, postData);

      const response = await fetch(url, {
        method: method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(postData),
      });

      if (response.ok) {
        const resultPost = await response.json();
        console.log(`Blog post ${isEditing ? 'updated' : 'created'} successfully:`, resultPost);
        onSave();
      } else {
        const error = await response.json();
        console.error(`Failed to ${isEditing ? 'update' : 'create'} blog post:`, error);
        alert(`Error: Failed to ${isEditing ? 'update' : 'create'} blog post. Please try again.`);
      }
    } catch (error) {
      console.error('Error saving post:', error);
      alert('Error: Failed to save post. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  const isFormValid = title.trim() && content.trim() && slug.trim();

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 p-6">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">
                {post ? 'Edit Post' : 'Create New Post'}
              </h1>
              <p className="text-gray-400">
                {post ? 'Update your blog post content' : 'Write and publish your new blog post'}
              </p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={onCancel}
                className="px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 hover:text-white font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!isFormValid || saving}
                className="px-4 py-2 bg-[#47B6C5] text-white rounded-lg hover:bg-[#47B6C5]/90 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : post ? 'Update Post' : 'Save Post'}
              </button>
            </div>
          </div>

          <div className="bg-gray-900/30 rounded-lg border border-gray-600 space-y-6 p-6">
            {/* Title */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-2">
                Title *
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter your blog post title"
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-[#47B6C5] focus:border-[#47B6C5]"
                required
              />
            </div>

            {/* Slug */}
            <div>
              <label htmlFor="slug" className="block text-sm font-medium text-gray-300 mb-2">
                URL Slug *
              </label>
              <div className="flex relative">
                <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-gray-600 bg-gray-700 text-gray-300 text-sm">
                  /blog/
                </span>
                <input
                  type="text"
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="url-friendly-title"
                  className={`flex-1 px-4 py-3 bg-gray-700 border rounded-r-lg text-white placeholder-gray-400 focus:ring-2 focus:border-transparent ${
                    slugStatus === 'checking' ? 'border-yellow-500 focus:ring-yellow-500' :
                    slugStatus === 'available' ? 'border-green-500 focus:ring-green-500' :
                    slugStatus === 'taken' ? 'border-red-500 focus:ring-red-500' :
                    'border-gray-600 focus:ring-[#47B6C5]'
                  }`}
                  required
                />
                {slugStatus === 'checking' && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-500"></div>
                  </div>
                )}
                {slugStatus === 'available' && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <svg className="h-4 w-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
                {slugStatus === 'taken' && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <svg className="h-4 w-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="mt-1">
                {slugStatus === 'checking' && (
                  <p className="text-sm text-yellow-400">Checking availability...</p>
                )}
                {slugStatus === 'available' && (
                  <p className="text-sm text-green-400">✓ This slug is available</p>
                )}
                {slugStatus === 'taken' && (
                  <p className="text-sm text-red-400">✗ This slug is already taken</p>
                )}
                {slugStatus === 'idle' && slug && (
                  <p className="text-sm text-gray-400">This will be the URL for your blog post</p>
                )}
              </div>
            </div>

            {/* Excerpt */}
            <div>
              <label htmlFor="excerpt" className="block text-sm font-medium text-gray-300 mb-2">
                Excerpt (Optional)
              </label>
              <textarea
                id="excerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Brief description of your post (used in previews and SEO)"
                rows={3}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-[#47B6C5] focus:border-[#47B6C5]"
              />
            </div>

            {/* Content */}
            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-300 mb-2">
                Content *
              </label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your blog post content here..."
                rows={20}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-[#47B6C5] focus:border-[#47B6C5] font-mono text-sm"
                required
              />
              <p className="mt-2 text-sm text-gray-400">
                Tip: You can use Markdown formatting in your content.
              </p>
            </div>

            {/* Status */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-300 mb-2">
                Status
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-[#47B6C5] focus:border-[#47B6C5]"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
              <p className="mt-1 text-sm text-gray-400">
                {status === 'draft' 
                  ? 'Post will be saved as a draft and not visible to the public.'
                  : 'Post will be published and visible to the public immediately.'
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
