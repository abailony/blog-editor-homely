'use client';

import { useState, useEffect, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { Highlight } from '@tiptap/extension-highlight';
import { Strike } from '@tiptap/extension-strike';
import { Underline } from '@tiptap/extension-underline';
import { Superscript } from '@tiptap/extension-superscript';
import { Subscript } from '@tiptap/extension-subscript';
import { Node } from '@tiptap/core';
import Cookies from 'js-cookie';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/stateful-button';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

// Custom Blog Link Node that renders as a div
const BlogLinkNode = Node.create({
  name: 'blogLink',
  
  group: 'inline',
  inline: true,
  atom: true,
  
  addAttributes() {
    return {
      href: {
        default: null,
      },
      title: {
        default: null,
      },
    }
  },
  
  parseHTML() {
    return [
      {
        tag: 'div[data-blog-link]',
      },
    ]
  },
  
  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      {
        ...HTMLAttributes,
        'data-blog-link': '',
        class: 'blog-link-item',
        contenteditable: 'false',
      },
      HTMLAttributes.title || 'Link',
    ]
  },
})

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
  post?: BlogPost;
  onSave: () => void;
  onCancel: () => void;
}

interface ImageUploadResult {
  id: string;
  filename: string;
  storage_url: string;
  alt_text?: string;
  caption?: string;
  width?: number;
  height?: number;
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
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showImageGallery, setShowImageGallery] = useState(false);
  const [images, setImages] = useState<ImageUploadResult[]>([]);
  const [isClient, setIsClient] = useState(false);
  const [showPostSearch, setShowPostSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [allPosts, setAllPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [searchPosition, setSearchPosition] = useState(0);
  const [searchCoordinates, setSearchCoordinates] = useState({ x: 0, y: 0 });
  const [editorReady, setEditorReady] = useState(false);

  // Ensure we're on the client side
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Initialize Tiptap editor (only on client side)
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
        },
        link: false, // Disable link from StarterKit to avoid duplication
        strike: false, // We'll use the separate Strike extension
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded-lg',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-[#47B6C5] hover:text-[#47B6C5]/80 underline',
        },
      }),
      Placeholder.configure({
        placeholder: 'Start writing your blog post...',
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      TextStyle,
      Color.configure({
        types: ['textStyle'],
      }),
      Highlight.configure({
        multicolor: true,
      }),
      Strike,
      Underline,
      Superscript,
      Subscript,
      BlogLinkNode, // Add our custom blog link node
    ],
    content: post?.content || '',
    immediatelyRender: false, // Fix SSR hydration mismatch
    editorProps: {
      attributes: {
        class: 'prose prose-invert max-w-none focus:outline-none min-h-[400px] p-4',
      },
    },
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML());
    },
    onCreate: ({ editor }) => {
      setEditorReady(true);
    },
  }, [isClient]); // Only initialize when client-side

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

      const response = await fetch(`${API_BASE_URL}/blog/check-slug?${params}`, {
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

  // Load images when component mounts
  useEffect(() => {
    loadImages();
  }, []);

  // Handle slash-triggered post search
  useEffect(() => {
    if (!editor || !editorReady) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === '/') {
        const { from } = editor.state.selection;
        setSearchPosition(from);
        
        // Get cursor coordinates
        const coords = editor.view.coordsAtPos(from);
        const editorRect = editor.view.dom.getBoundingClientRect();
        
        setSearchCoordinates({
          x: coords.left - editorRect.left,
          y: coords.bottom - editorRect.top + 10 // 10px below cursor
        });
        
        setShowPostSearch(true);
        setSearchQuery('');
        
        // Load all posts automatically when bubble opens
        loadAllPosts().then((posts) => {
          setAllPosts(posts);
          setSearchResults(posts);
        });
        
        event.preventDefault();
      }
    };

    // Use DOM event listener instead of Tiptap events
    const editorElement = editor.view.dom;
    if (editorElement) {
      editorElement.addEventListener('keydown', handleKeyDown);
    }
    
    return () => {
      if (editorElement) {
        editorElement.removeEventListener('keydown', handleKeyDown);
      }
    };
  }, [editor, editorReady]);

  // Handle ESC key globally when search is open
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showPostSearch) {
        setShowPostSearch(false);
        editor?.commands.focus();
      }
    };

    if (showPostSearch) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showPostSearch, editor]);

  const loadImages = async () => {
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/blog/images?reusable_only=true`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setImages(data);
      }
    } catch (error) {
      console.error('Error loading images:', error);
    }
  };

  const handleImageUpload = async (file: File) => {
    // File size validation (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      alert('Image size must be less than 5MB. Please compress your image and try again.');
      return;
    }

    console.log('Starting image upload for file:', file.name, 'Size:', file.size);
    setUploadingImage(true);
    setUploadProgress(0);
    
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        console.error('No access token found');
        return;
      }

      // Compress image on client side before upload
      setUploadProgress(20);
      const compressedFile = await compressImage(file);
      console.log('Compressed file size:', compressedFile.size);
      setUploadProgress(40);

      console.log('Uploading image to:', `${API_BASE_URL}/blog/images/upload`);
      const formData = new FormData();
      formData.append('file', compressedFile);
      formData.append('is_reusable', 'true');

      setUploadProgress(60);
      const response = await fetch(`${API_BASE_URL}/blog/images/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      setUploadProgress(80);
      console.log('Upload response status:', response.status);
      if (response.ok) {
        const uploadedImage = await response.json();
        console.log('Upload successful:', uploadedImage);
        
        setUploadProgress(90);
        // Add image to editor immediately
        editor?.chain().focus().setImage({ 
          src: uploadedImage.storage_url,
          alt: uploadedImage.alt_text || file.name,
        }).run();
        
        setUploadProgress(100);
        console.log('Image added to editor');
        
        // Refresh images list in background (non-blocking)
        setTimeout(() => {
          loadImages();
        }, 100);
      } else {
        const errorText = await response.text();
        console.error('Failed to upload image:', response.status, errorText);
        alert('Failed to upload image. Please try again.');
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Error uploading image. Please try again.');
    } finally {
      setUploadingImage(false);
      setTimeout(() => setUploadProgress(0), 1000); // Reset progress after 1 second
    }
  };

  // Client-side image compression
  const compressImage = (file: File, maxWidth: number = 1920, quality: number = 0.8): Promise<File> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new window.Image();
      
      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Draw and compress
        ctx?.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file); // Fallback to original
            }
          },
          'image/jpeg',
          quality
        );
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  const insertImageFromGallery = (image: ImageUploadResult) => {
    editor?.chain().focus().setImage({ 
      src: image.storage_url,
      alt: image.alt_text || image.filename,
    }).run();
    setShowImageGallery(false);
  };

  const loadAllPosts = async () => {
    setLoadingPosts(true);
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) {
        console.log('No blog access token found');
        return [];
      }

      console.log('Loading posts with token:', token.substring(0, 10) + '...');

      // First get user info to get accessible tenant
      const userResponse = await fetch(`${API_BASE_URL}/blog/staff/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!userResponse.ok) {
        console.log('Failed to get user info:', userResponse.status, userResponse.statusText);
        return [];
      }

      const userData = await userResponse.json();
      console.log('User data:', userData);
      const accessibleTenants = userData.accessible_tenants || [];
      
      if (accessibleTenants.length === 0) {
        console.log('No accessible tenants found');
        return [];
      }

      // Use the first accessible tenant
      const tenantId = accessibleTenants[0].tenant_id;
      console.log('Using tenant ID:', tenantId);

      const response = await fetch(`${API_BASE_URL}/blog/posts?tenant_id=${tenantId}&limit=50`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const posts = await response.json();
        console.log('Loaded posts:', posts.length);
        // Sort by most recent first (assuming posts have created_at or updated_at)
        return posts.sort((a: any, b: any) => {
          const dateA = new Date(a.updated_at || a.created_at || 0);
          const dateB = new Date(b.updated_at || b.created_at || 0);
          return dateB.getTime() - dateA.getTime();
        });
      } else {
        console.log('Failed to load posts:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoadingPosts(false);
    }
    return [];
  };

  const searchPostsForLinking = async (query: string) => {
    try {
      const token = Cookies.get('blog_access_token');
      if (!token) return [];

      const response = await fetch(`${API_BASE_URL}/blog/posts/search?query=${encodeURIComponent(query)}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const posts = data.posts || [];
        // Sort by most recent first
        return posts.sort((a: any, b: any) => {
          const dateA = new Date(a.updated_at || a.created_at || 0);
          const dateB = new Date(b.updated_at || b.created_at || 0);
          return dateB.getTime() - dateA.getTime();
        });
      }
      return [];
    } catch (error) {
      console.error('Error searching posts:', error);
      return [];
    }
  };

  const handlePostSearch = async (query: string) => {
    if (query.length < 2) {
      // Show all posts when query is less than 2 characters
      setSearchResults(allPosts);
      return;
    }

    // Client-side filtering of all posts
    const filteredPosts = allPosts.filter((post: any) => {
      const searchTerm = query.toLowerCase();
      return (
        post.title.toLowerCase().includes(searchTerm) ||
        post.excerpt?.toLowerCase().includes(searchTerm) ||
        post.slug.toLowerCase().includes(searchTerm)
      );
    });

    setSearchResults(filteredPosts);
  };

  const insertPostLink = (post: any) => {
    if (!editor) return;
    
    const linkText = post.title;
    const linkUrl = `https://hooomely.com/blog/${post.slug}`;
    
    // Insert the custom blog link node as a div element
    editor.commands.setTextSelection(searchPosition);
    editor.commands.insertContent({
      type: 'blogLink',
      attrs: {
        href: linkUrl,
        title: linkText,
      },
    });
    
    // Add a space after the link
    editor.commands.insertContent(' ');
    
    setShowPostSearch(false);
    editor.commands.focus();
  };

  const addInternalLink = async () => {
    const query = window.prompt('Search for a post to link to:');
    if (!query) return;

    const posts = await searchPostsForLinking(query);
    if (posts.length === 0) {
      alert('No posts found matching your search.');
      return;
    }

    // Show post selection dialog
    const postTitles = posts.map((post: any, index: number) => 
      `${index + 1}. ${post.title}`
    ).join('\n');
    
    const selection = window.prompt(`Select a post to link to:\n\n${postTitles}\n\nEnter the number:`);
    const selectedIndex = parseInt(selection || '0') - 1;
    
    if (selectedIndex >= 0 && selectedIndex < posts.length) {
      const selectedPost = posts[selectedIndex];
      const linkText = window.prompt('Enter link text:', selectedPost.title);
      
      if (linkText) {
        editor?.chain().focus().setLink({ 
          href: `/blog/${selectedPost.slug}`,
        }).insertContent(linkText).run();
      }
    }
  };

  const handleSave = async () => {
    if (!editor) return;
    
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
        content: editor.getHTML(),
        excerpt: excerpt.trim() || null,
        slug: slug.trim(),
        status: status,
        meta_description: excerpt.trim() || null,
        meta_keywords: [],
        category_ids: [],
        tag_ids: [],
        content_format: 'rich_text'
      };

      // Determine if we're creating or updating
      const isEditing = !!post?.id;
      const url = isEditing 
        ? `${API_BASE_URL}/blog/posts/${post.id}`
        : `${API_BASE_URL}/blog/posts`;
      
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

  const isFormValid = title.trim() && editor?.getText().trim() && slug.trim();

  if (!editor || !isClient || !editorReady) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-black">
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
                <div className="flex space-x-4">
                  <button
                    onClick={onCancel}
                    className="px-8 py-4 border-2 border-slate-500/50 text-slate-300 rounded-2xl hover:bg-slate-700/50 hover:text-white font-semibold transition-all duration-300 hover:border-slate-400/70 transform hover:scale-105 shadow-lg hover:shadow-xl backdrop-blur-sm"
                  >
                    Cancel
                  </button>
                  <Button
                    onClick={handleSave}
                    disabled={!isFormValid || saving}
                    className="px-8 py-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white rounded-2xl hover:from-emerald-600 hover:via-teal-600 hover:to-cyan-600 font-bold transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed shadow-2xl hover:shadow-emerald-500/25 transform hover:scale-105 border border-emerald-400/30"
                  >
                    {post ? 'Update Post' : 'Save Post'}
                  </Button>
                </div>
          </div>

          <div className="bg-slate-900/40 rounded-2xl border border-slate-700 space-y-6 p-8 shadow-xl">
            {/* Title */}
            <div>
              <label htmlFor="title" className="block text-sm font-semibold text-slate-200 mb-3">
                Title *
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter your blog post title"
                className="w-full px-5 py-4 bg-slate-800 border border-slate-600 rounded-xl text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 shadow-inner"
                required
              />
            </div>

            {/* Slug */}
            <div>
              <label htmlFor="slug" className="block text-sm font-semibold text-slate-200 mb-3">
                URL Slug *
              </label>
              <div className="flex relative">
                <span className="inline-flex items-center px-4 py-4 rounded-l-xl border border-r-0 border-slate-600 bg-slate-700 text-slate-300 text-sm font-medium">
                  /blog/
                </span>
                <input
                  type="text"
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="url-friendly-title"
                  className={`flex-1 px-5 py-4 bg-slate-800 border rounded-r-xl text-white placeholder-slate-400 focus:ring-2 focus:border-transparent transition-all duration-200 ${
                    slugStatus === 'checking' ? 'border-amber-500 focus:ring-amber-500' :
                    slugStatus === 'available' ? 'border-emerald-500 focus:ring-emerald-500' :
                    slugStatus === 'taken' ? 'border-red-500 focus:ring-red-500' :
                    'border-slate-600 focus:ring-emerald-500'
                  }`}
                  required
                />
                {slugStatus === 'checking' && (
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-amber-500"></div>
                  </div>
                )}
                {slugStatus === 'available' && (
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                    <svg className="h-5 w-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
                {slugStatus === 'taken' && (
                  <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                    <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="mt-1">
                {slugStatus === 'checking' && (
                  <p className="text-sm text-amber-400 font-medium">Checking availability...</p>
                )}
                {slugStatus === 'available' && (
                  <p className="text-sm text-emerald-400 font-medium">✓ This slug is available</p>
                )}
                {slugStatus === 'taken' && (
                  <p className="text-sm text-red-400 font-medium">✗ This slug is already taken</p>
                )}
                {slugStatus === 'idle' && slug && (
                  <p className="text-sm text-gray-400">This will be the URL for your blog post</p>
                )}
              </div>
            </div>

            {/* Excerpt */}
            <div>
              <label htmlFor="excerpt" className="block text-sm font-semibold text-slate-200 mb-3">
                Excerpt (Optional)
              </label>
              <textarea
                id="excerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Brief description of your post (used in previews and SEO)"
                rows={3}
                className="w-full px-5 py-4 bg-slate-800 border border-slate-600 rounded-xl text-white placeholder-slate-400 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200 resize-none"
              />
            </div>

              {/* Rich Text Editor */}
              <div>
                <label className="block text-sm font-semibold text-slate-200 mb-3">
                  Content *
                </label>

                {/* Clean Professional Toolbar */}
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-600/50 rounded-t-xl p-4 flex flex-wrap gap-3 shadow-2xl backdrop-blur-sm">
                
                {/* Essential Text Formatting */}
                <div className="flex gap-2 border-r border-slate-500/30 pr-3">
                  <button
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('bold') 
                        ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/25 border border-blue-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Bold"
                  >
                    B
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('italic') 
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25 border border-purple-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Italic"
                  >
                    <span className="italic">I</span>
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('strike') 
                        ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg shadow-red-500/25 border border-red-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Strikethrough"
                  >
                    <span className="line-through">S</span>
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleUnderline().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('underline') 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg shadow-green-500/25 border border-green-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Underline"
                  >
                    <span className="underline">U</span>
                  </button>
                </div>

                {/* Headings */}
                <div className="flex gap-2 border-r border-slate-500/30 pr-3">
                  <button
                    onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('heading', { level: 1 }) 
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 border border-emerald-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Heading 1"
                  >
                    H1
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('heading', { level: 2 }) 
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 border border-emerald-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Heading 2"
                  >
                    H2
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('heading', { level: 3 }) 
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 border border-emerald-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Heading 3"
                  >
                    H3
                  </button>
                </div>

                {/* Lists */}
                <div className="flex gap-2 border-r border-slate-500/30 pr-3">
                  <button
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('bulletList') 
                        ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg shadow-yellow-500/25 border border-yellow-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Bullet List"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                  <button
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('orderedList') 
                        ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg shadow-yellow-500/25 border border-yellow-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Numbered List"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12h.01M3 6h.01M3 18h.01M7 12h14M7 6h14M7 18h14" />
                    </svg>
                  </button>
                </div>

                {/* Media */}
                <div className="flex gap-2 border-r border-slate-500/30 pr-3">
                  <button
                    onClick={() => {
                      console.log('Image upload button clicked');
                      const fileInput = document.getElementById('image-upload');
                      if (fileInput) {
                        console.log('File input found, clicking...');
                        fileInput.click();
                      } else {
                        console.error('File input not found!');
                      }
                    }}
                    disabled={uploadingImage}
                    className="px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50 disabled:opacity-50"
                    title="Upload Image"
                  >
                    {uploadingImage ? (
                      <div className="relative">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-white">
                          {uploadProgress}%
                        </div>
                      </div>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    )}
                  </button>
                </div>

                {/* Code Block */}
                <div className="flex gap-2 border-r border-slate-500/30 pr-3">
                  <button
                    onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('codeBlock') 
                        ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-lg shadow-indigo-500/25 border border-indigo-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Code Block"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                    </svg>
                  </button>
                </div>

                {/* Highlight and Color */}
                <div className="flex gap-2">
                  <button
                    onClick={() => editor.chain().focus().toggleHighlight().run()}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 ${
                      editor.isActive('highlight') 
                        ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg shadow-yellow-500/25 border border-yellow-400/50' 
                        : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50'
                    }`}
                    title="Highlight"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                    </svg>
                  </button>
                  <button
                    onClick={() => editor.chain().focus().setColor('#ff0000').run()}
                    className="px-4 py-2 rounded-xl text-sm font-black transition-all duration-300 transform hover:scale-105 bg-slate-700/50 text-slate-300 hover:bg-slate-600/70 hover:text-white border border-slate-600/30 hover:border-slate-500/50"
                    title="Text Color"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM21 5a2 2 0 00-2-2h-4a2 2 0 00-2 2v12a4 4 0 004 4h4a2 2 0 002-2V5z" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Editor Content */}
              <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border border-slate-600/50 border-t-0 rounded-b-xl min-h-[400px] relative shadow-2xl backdrop-blur-sm">
                <style jsx>{`
                  .ProseMirror .blog-link-item {
                    color: #60a5fa !important;
                    text-decoration: underline !important;
                    text-decoration-color: #60a5fa !important;
                    text-underline-offset: 2px;
                    display: inline;
                    font-weight: 500;
                    transition: all 0.2s ease;
                    cursor: pointer;
                    user-select: none;
                    font-size: inherit;
                    line-height: inherit;
                    contenteditable: false;
                    background: none;
                    border: none;
                    padding: 0;
                    margin: 0;
                    box-shadow: none;
                  }

                  .ProseMirror .blog-link-item:hover {
                    color: #93c5fd !important;
                    text-decoration-color: #93c5fd !important;
                    text-decoration-thickness: 2px;
                  }

                  .ProseMirror .blog-link-item:active {
                    color: #3b82f6 !important;
                    text-decoration-color: #3b82f6 !important;
                  }

                  /* Prevent any editing of the link item */
                  .ProseMirror .blog-link-item {
                    pointer-events: auto;
                    -webkit-user-select: none;
                    -moz-user-select: none;
                    -ms-user-select: none;
                    user-select: none;
                  }

                  /* Image styling */
                  .ProseMirror img {
                    max-width: 100%;
                    height: auto;
                    border-radius: 8px;
                    margin: 16px 0;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                    display: block;
                  }

                  .ProseMirror img[src=""] {
                    display: none;
                  }

                  .ProseMirror img:not([src]) {
                    display: none;
                  }
                `}</style>
                <EditorContent editor={editor} />
                
                {/* Slash-triggered Post Search - Dark Bubble UI */}
                {showPostSearch && (
                  <div 
                    className="absolute z-50"
                    style={{
                      left: `${searchCoordinates.x}px`,
                      top: `${searchCoordinates.y}px`,
                    }}
                  >
                    <div className="bg-black border border-gray-700 rounded-2xl shadow-2xl w-96 max-h-[500px] overflow-hidden animate-in slide-in-from-top-2 duration-200">
                      {/* Header */}
                      <div className="p-4 border-b border-gray-700 bg-gray-900">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full flex items-center justify-center">
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="font-semibold text-white">Link to Blog Post</h3>
                            <p className="text-xs text-gray-400">Search and select a post to link</p>
                          </div>
                        </div>
                      </div>

                      {/* Search Input */}
                      <div className="p-4 bg-black">
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Type to search blog posts..."
                            value={searchQuery}
                            onChange={(e) => {
                              setSearchQuery(e.target.value);
                              handlePostSearch(e.target.value);
                            }}
                            className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                            autoFocus
                          />
                          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                            <div className="w-6 h-6 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full flex items-center justify-center">
                              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Results */}
                      <div className="max-h-64 overflow-y-auto bg-black">
                        {loadingPosts ? (
                          <div className="px-4 pb-4">
                            <div className="text-center py-8">
                              <div className="w-16 h-16 bg-gradient-to-r from-emerald-500/20 to-teal-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                              </div>
                              <p className="text-gray-300 font-medium">Loading posts...</p>
                              <p className="text-sm text-gray-500 mt-1">
                                Fetching your recent blog posts
                              </p>
                            </div>
                          </div>
                        ) : searchResults.length > 0 ? (
                          <div className="px-4 pb-4">
                            {searchResults.map((post, index) => (
                              <button
                                key={post.id}
                                onClick={() => insertPostLink(post)}
                                className="w-full p-3 text-left hover:bg-gray-900 rounded-xl transition-all duration-200 group border border-transparent hover:border-gray-600 hover:shadow-lg mb-2"
                              >
                                <div className="flex items-start gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
                                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-white group-hover:text-emerald-400 transition-colors duration-200 truncate">
                                      {post.title}
                                    </div>
                                    {post.excerpt && (
                                      <div className="text-sm text-gray-400 mt-1 line-clamp-2">
                                        {post.excerpt}
                                      </div>
                                    )}
                                    <div className="flex items-center gap-2 mt-2">
                                      <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-full border border-emerald-500/30">
                                        {post.status}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        hooomely.com/blog/{post.slug}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        ) : searchQuery.length >= 2 ? (
                          <div className="px-4 pb-4">
                            <div className="text-center py-8">
                              <div className="w-16 h-16 bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-3">
                                <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                              </div>
                              <p className="text-gray-300 font-medium">No posts found</p>
                              <p className="text-sm text-gray-500 mt-1">
                                Try searching with different keywords
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="px-4 pb-4">
                            <div className="text-center py-8">
                              <div className="w-16 h-16 bg-gradient-to-r from-emerald-500/20 to-teal-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                                <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                              </div>
                              <p className="text-gray-300 font-medium">Recent Blog Posts</p>
                              <p className="text-sm text-gray-500 mt-1">
                                Type to filter posts or select from recent ones
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="p-4 border-t border-gray-700 bg-gray-900">
                        <div className="flex items-center justify-between text-xs text-gray-400">
                          <div className="flex items-center gap-2">
                            <kbd className="px-2 py-1 bg-gray-800 border border-gray-600 rounded text-gray-300">Enter</kbd>
                            <span>to select</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <kbd className="px-2 py-1 bg-gray-800 border border-gray-600 rounded text-gray-300">Esc</kbd>
                            <span>to close</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Hidden file input for image upload */}
              <input
                id="image-upload"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  console.log('File input changed');
                  const file = e.target.files?.[0];
                  if (file) {
                    console.log('File selected:', file.name, file.type, file.size);
                    handleImageUpload(file);
                  } else {
                    console.log('No file selected');
                  }
                }}
                className="hidden"
              />

              <p className="mt-2 text-sm text-gray-400">
                Use the toolbar above to format your content. You can upload images, add links, and use rich text formatting.
              </p>
            </div>

            {/* Status */}
            <div>
              <label htmlFor="status" className="block text-sm font-semibold text-slate-200 mb-3">
                Status
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                className="w-full px-5 py-4 bg-slate-800 border border-slate-600 rounded-xl text-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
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

      {/* Image Gallery Modal */}
      {showImageGallery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-lg p-6 max-w-4xl max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">Select Image</h3>
              <button
                onClick={() => setShowImageGallery(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((image) => (
                <div
                  key={image.id}
                  className="bg-gray-700 rounded-lg p-3 cursor-pointer hover:bg-gray-600 transition-colors"
                  onClick={() => insertImageFromGallery(image)}
                >
                  <img
                    src={image.storage_url}
                    alt={image.alt_text || image.filename}
                    className="w-full h-24 object-cover rounded mb-2"
                  />
                  <p className="text-sm text-gray-300 truncate">{image.filename}</p>
                  {image.alt_text && (
                    <p className="text-xs text-gray-400 truncate">{image.alt_text}</p>
                  )}
                </div>
              ))}
            </div>
            
            {images.length === 0 && (
              <p className="text-gray-400 text-center py-8">No images available. Upload some images first.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
