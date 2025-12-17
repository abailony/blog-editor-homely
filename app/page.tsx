'use client';

import { useEffect } from 'react';
import { useAuth } from './providers/AuthProvider';
import LoginForm from './components/LoginForm';
import LoadingSpinner from './components/LoadingSpinner';
import { useRouter } from 'next/navigation';

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push('/posts');
    }
  }, [isAuthenticated, loading, router]);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <main className="min-h-screen bg-black">
      {isAuthenticated ? (
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
        </div>
      ) : (
        <LoginForm />
      )}
    </main>
  );
}