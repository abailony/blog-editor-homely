'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Cookies from 'js-cookie';

interface BlogEditor {
  id: string;
  email: string;
  full_name: string;
  roles: string[];
  is_blog_editor: boolean;
  accessible_tenants: Array<{
    tenant_id: string;
    tenant_name: string;
    permissions: {
      can_create: boolean;
      can_edit_own: boolean;
      can_edit_others: boolean;
      can_delete: boolean;
      can_publish: boolean;
    };
  }>;
}

interface AuthContextType {
  user: BlogEditor | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<BlogEditor | null>(null);
  const [loading, setLoading] = useState(true);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      
      const response = await fetch(`${API_BASE_URL}/blog/staff/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Login failed');
      }

      const data = await response.json();
      
      // Store tokens in cookies
      Cookies.set('blog_access_token', data.access_token, { expires: 1 }); // 1 day
      if (data.refresh_token) {
        Cookies.set('blog_refresh_token', data.refresh_token, { expires: 7 }); // 7 days
      }
      
      // Fetch user profile after successful login
      await fetchUserProfile(data.access_token);
      
      return true;
    } catch (error) {
      console.error('Login error:', error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProfile = async (token: string) => {
    try {
      // First get basic user profile
      const profileResponse = await fetch(`${API_BASE_URL}/blog/staff/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (profileResponse.ok) {
        const userData = await profileResponse.json();
        console.log('Blog editor user data:', userData);
        
        // The blog staff endpoint already returns the correct structure
        setUser(userData);
      } else {
        console.error('Failed to fetch user profile');
        setUser(null);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setUser(null);
    }
  };

  const logout = () => {
    // Clear cookies
    Cookies.remove('blog_access_token');
    Cookies.remove('blog_refresh_token');
    
    // Clear user state
    setUser(null);
  };

  const checkAuth = async () => {
    try {
      const token = Cookies.get('blog_access_token');
      
      if (!token) {
        setLoading(false);
        return;
      }

      // Verify token and get user info
      const response = await fetch(`${API_BASE_URL}/blog/staff/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const userData = await response.json();
        console.log('Blog editor user data (checkAuth):', userData);
        
        // The blog staff endpoint already returns the correct structure
        setUser(userData);
      } else {
        // Token is invalid, clear it
        logout();
      }
    } catch (error) {
      console.error('Auth check error:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const value: AuthContextType = {
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
