'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Chrome as Home, ClipboardCheck, FileText, GraduationCap, Library, BookOpen, Bot, PenLine } from 'lucide-react';
import { supabase, Profile, Course } from '@/lib/supabase';
import CollapsibleSidebar, { NavItem, NavSection, AddButtonItem } from './CollapsibleSidebar';
import PortalHeader from './PortalHeader';

interface EducatorLayoutProps {
  children: ReactNode;
  wide?: boolean;
  profile?: Profile;
}

export default function EducatorLayout({ children, profile, wide = false }: EducatorLayoutProps) {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (profile?.id) {
      loadCourses();
    }
  }, [profile?.id]);

  const loadCourses = async () => {
    if (!profile?.id) return;

    const { data } = await supabase
      .from('courses')
      .select('*')
      .eq('educator_id', profile.id)
      .order('created_at', { ascending: false });

    if (data) {
      setCourses(data);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const mainNavItems: NavItem[] = [
    { icon: Home, label: 'Dashboard', path: '/educator/dashboard' },
    { icon: Bot, label: 'Multi-Model Playground', path: '/educator/llm-playground' },
    { icon: PenLine, label: 'Socratic Writing Studio', path: '/educator/socratic-writing' },
    { icon: FileText, label: 'Avatar Lecture Studio', path: '/educator/lecture/new' },
    { icon: GraduationCap, label: 'Personalized Quiz Generator', path: '/educator/quiz/new' },
    { icon: ClipboardCheck, label: 'AI Policy Builder', path: '/educator/policy-suggestor', comingSoon: true },
  ];

  const courseNavItems: NavItem[] = courses.map(course => ({
    icon: BookOpen,
    label: course.title,
    path: `/educator/course/${course.id}`,
  }));

  const addCourseButton: AddButtonItem = {
    type: 'add-button',
    label: 'Add Course',
    onClick: () => router.push('/educator/course/new'),
  };

  const sections: NavSection[] = [
    {
      items: mainNavItems,
    },
    {
      title: 'My Courses',
      items: [
        ...courseNavItems,
        addCourseButton,
      ],
    },
    {
      title: 'Resources',
      items: [
        { icon: Library, label: 'Library', path: '/educator/library' },
      ],
    },
  ];

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-gray-50">
      <PortalHeader wide={wide} role="educator" profile={profile} mobileNavOpen={mobileNavOpen} onOpenNavigation={() => setMobileNavOpen(true)} onSignOut={handleSignOut} />

      <div className={`mx-auto flex w-full min-w-0 overflow-x-hidden ${wide ? 'max-w-[1920px]' : 'max-w-screen-2xl'}`}>
        <CollapsibleSidebar
          sections={sections}
          variant="educator"
          mobileOpen={mobileNavOpen}
          onMobileOpenChange={setMobileNavOpen}
        />

        <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-4 transition-all duration-300 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
