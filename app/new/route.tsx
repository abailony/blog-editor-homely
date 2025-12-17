'use client';

import { useState } from 'react';
import BlogPostEditor from '../components/EnhancedBlogPostEditor';

export default function NewBlogPost() {
  const handleSave = async () => {
    // Handle saving the new blog post
  };

  const handleCancel = () => {
    // Handle canceling/navigating away
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Create New Blog Post</h1>
      
      <BlogPostEditor
        onSave={handleSave}
        onCancel={handleCancel}
      />
    </div>
  );
}
