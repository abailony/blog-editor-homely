'use client';

import { useState, useEffect } from 'react';

interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
}

interface Tag {
  id: string;
  name: string;
  slug: string;
}

export default function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showTagForm, setShowTagForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  
  // Form states
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [categoryColor, setCategoryColor] = useState('#3B82F6');
  const [tagName, setTagName] = useState('');

  useEffect(() => {
    fetchCategories();
    fetchTags();
  }, []);

  const fetchCategories = async () => {
    // Mock data - implement actual API call
    setCategories([
      { id: '1', name: 'Investment', slug: 'investment', description: 'Real estate investment topics', color: '#3B82F6' },
      { id: '2', name: 'Market Analysis', slug: 'market-analysis', description: 'Market trends and analysis', color: '#10B981' },
      { id: '3', name: 'Buying Guide', slug: 'buying-guide', description: 'Guide for property buyers', color: '#F59E0B' },
    ]);
  };

  const fetchTags = async () => {
    // Mock data - implement actual API call
    setTags([
      { id: '1', name: 'beginner', slug: 'beginner' },
      { id: '2', name: 'trends', slug: 'trends' },
      { id: '3', name: 'first-time', slug: 'first-time' },
      { id: '4', name: 'neighborhoods', slug: 'neighborhoods' },
    ]);
  };

  const handleSaveCategory = async () => {
    if (!categoryName.trim()) return;

    const categoryData = {
      id: editingCategory?.id || Date.now().toString(),
      name: categoryName.trim(),
      description: categoryDescription.trim(),
      color: categoryColor,
      slug: categoryName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
    };

    if (editingCategory) {
      setCategories(categories.map(cat => cat.id === editingCategory.id ? categoryData : cat));
    } else {
      setCategories([...categories, categoryData]);
    }

    // Reset form
    setCategoryName('');
    setCategoryDescription('');
    setCategoryColor('#3B82F6');
    setEditingCategory(null);
    setShowCategoryForm(false);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description || '');
    setCategoryColor(category.color || '#3B82F6');
    setShowCategoryForm(true);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      setCategories(categories.filter(cat => cat.id !== categoryId));
    }
  };

  const handleSaveTag = async () => {
    if (!tagName.trim()) return;

    const tagData = {
      id: Date.now().toString(),
      name: tagName.trim(),
      slug: tagName.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
    };

    setTags([...tags, tagData]);
    setTagName('');
    setShowTagForm(false);
  };

  const handleDeleteTag = async (tagId: string) => {
    if (window.confirm('Are you sure you want to delete this tag?')) {
      setTags(tags.filter(tag => tag.id !== tagId));
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 p-6">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Categories & Tags</h1>
            <p className="text-gray-400">Organize your blog content with categories and tags</p>
          </div>

          {/* Categories Section */}
          <div className="bg-gray-900/30 rounded-lg border border-gray-600">
            <div className="px-6 py-4 border-b border-gray-600">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Categories</h2>
                  <p className="text-sm text-gray-400">Main content categories for your blog posts</p>
                </div>
                <button
                  onClick={() => setShowCategoryForm(!showCategoryForm)}
                  className="bg-[#47B6C5] hover:bg-[#47B6C5]/90 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  {showCategoryForm ? 'Cancel' : 'Add Category'}
                </button>
              </div>
            </div>

            {showCategoryForm && (
              <div className="px-6 py-4 bg-gray-800/50 border-b border-gray-600">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Category Name *
                    </label>
                    <input
                      type="text"
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="e.g., Investment Tips"
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-[#47B6C5] focus:border-[#47B6C5]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Description
                    </label>
                    <textarea
                      value={categoryDescription}
                      onChange={(e) => setCategoryDescription(e.target.value)}
                      placeholder="Brief description of this category"
                      rows={2}
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-[#47B6C5] focus:border-[#47B6C5]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Color
                    </label>
                    <input
                      type="color"
                      value={categoryColor}
                      onChange={(e) => setCategoryColor(e.target.value)}
                      className="w-20 h-10 border border-gray-600 rounded-lg"
                    />
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={handleSaveCategory}
                      disabled={!categoryName.trim()}
                      className="bg-[#47B6C5] hover:bg-[#47B6C5]/90 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                    >
                      {editingCategory ? 'Update Category' : 'Add Category'}
                    </button>
                    <button
                      onClick={() => {
                        setShowCategoryForm(false);
                        setEditingCategory(null);
                        setCategoryName('');
                        setCategoryDescription('');
                        setCategoryColor('#3B82F6');
                      }}
                      className="border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 hover:text-white px-4 py-2 font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="p-6">
              {categories.length > 0 ? (
                <div className="space-y-3">
                  {categories.map((category) => (
                    <div key={category.id} className="flex items-center justify-between p-4 border border-gray-600 rounded-lg hover:bg-gray-800/30 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: category.color }}
                        />
                        <div>
                          <h3 className="font-medium text-white">{category.name}</h3>
                          {category.description && (
                            <p className="text-sm text-gray-400">{category.description}</p>
                          )}
                          <p className="text-xs text-gray-500">/{category.slug}</p>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditCategory(category)}
                          className="text-[#47B6C5] hover:text-[#47B6C5]/80 font-medium text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
                          className="text-red-400 hover:text-red-300 font-medium text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-400">No categories created yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Tags Section */}
          <div className="bg-gray-900/30 rounded-lg border border-gray-600">
            <div className="px-6 py-4 border-b border-gray-600">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">Tags</h2>
                  <p className="text-sm text-gray-400">Keywords and topics for better content organization</p>
                </div>
                <button
                  onClick={() => setShowTagForm(!showTagForm)}
                  className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  {showTagForm ? 'Cancel' : 'Add Tag'}
                </button>
              </div>
            </div>

            {showTagForm && (
              <div className="px-6 py-4 bg-gray-800/50 border-b border-gray-600">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">
                      Tag Name *
                    </label>
                    <input
                      type="text"
                      value={tagName}
                      onChange={(e) => setTagName(e.target.value)}
                      placeholder="e.g., beginner-friendly"
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={handleSaveTag}
                      disabled={!tagName.trim()}
                      className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                    >
                      Add Tag
                    </button>
                    <button
                      onClick={() => {
                        setShowTagForm(false);
                        setTagName('');
                      }}
                      className="border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 hover:text-white px-4 py-2 font-medium transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="p-6">
              {tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <div key={tag.id} className="flex items-center space-x-2 bg-gray-700 rounded-full px-3 py-1">
                      <span className="text-sm font-medium text-white">{tag.name}</span>
                      <button
                        onClick={() => handleDeleteTag(tag.id)}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-400">No tags created yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
