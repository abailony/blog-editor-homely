'use client';

import { useState } from 'react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import { IconArrowLeft, IconSettings, IconPlus, IconFileText, IconTags } from '@tabler/icons-react';
import { useAuth } from '../providers/AuthProvider';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import { motion } from "motion/react";

interface BlogSidebarProps {
  children: React.ReactNode;
}

// Logo Components (from original Dashboard)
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

export default function BlogSidebar({ children }: BlogSidebarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    Cookies.remove('blog_access_token');
    logout();
    router.push('/');
  };

  const links = [
    {
      label: "Dashboard",
      href: "/posts",
      icon: (
        <IconFileText className="h-5 w-5 shrink-0 text-white" />
      ),
    },
    {
      label: "Add Post",
      href: "/create",
      icon: (
        <IconPlus className="h-5 w-5 shrink-0 text-white" />
      ),
    },
    {
      label: "View Posts",
      href: "/posts",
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
      onClick: handleLogout,
    },
  ];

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
                  link={link}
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
                label: user?.full_name || user?.email || "Blog Editor",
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
          {children}
        </div>
      </div>
    </div>
  );
}
