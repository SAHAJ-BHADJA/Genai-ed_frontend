'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Chrome as Home, Lightbulb, Video, ClipboardCheck, BookOpen, Library, Bot } from 'lucide-react';
import { supabase, Profile } from '@/lib/supabase';
import CollapsibleSidebar, { NavItem, NavSection } from './CollapsibleSidebar';
import PortalHeader from './PortalHeader';
import { listStudentCourseEnrollments } from '@/lib/studentEnrollment';

interface Course {
  id: string;
  course_number: string;
  title: string;
  semester: string;
  newLecturesCount?: number;
}

interface StudentLayoutProps {
  children: React.ReactNode;
  wide?: boolean;
  profile: Profile;
}

export default function StudentLayout({ children, profile, wide = false }: StudentLayoutProps) {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    loadCourses();
  }, [profile.id]);

  const loadCourses = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const enrolledCourses = await listStudentCourseEnrollments(user.id, user.email);

    if (enrolledCourses && enrolledCourses.length > 0) {
      const courseIds = enrolledCourses.map(ec => ec.course_id);
      const { data: coursesData } = await supabase
        .from('courses')
        .select('id, course_number, title, semester')
        .in('id', courseIds)
        .order('course_number');

      if (coursesData) {
        setCourses(coursesData);
      }
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const mainNavItems: NavItem[] = [
    { icon: Home, label: 'Dashboard', path: '/student/dashboard' },
    { icon: Bot, label: 'Multi-Model Playground', path: '/student/llm-playground' },
    { icon: Video, label: 'Socratic Writing Studio', path: '/student/brainstorming' },
    { icon: Lightbulb, label: 'Avatar Lecture Studio', path: '/student/create-lecture' },
    { icon: ClipboardCheck, label: 'Knowledge Check', path: '/student/test-knowledge' },
  ];

  const courseNavItems: NavItem[] = courses.map(course => ({
    icon: BookOpen,
    label: course.title || course.course_number,
    path: `/student/course/${course.id}`,
    badge: course.newLecturesCount,
  }));

  const sections: NavSection[] = [
    {
      items: mainNavItems,
    },
    {
      title: 'My Courses',
      items: courseNavItems.length > 0 ? courseNavItems : [
        <div key="no-courses" className="px-4 py-2 text-xs text-gray-500">
          No courses enrolled
        </div>
      ],
    },
    {
      title: 'Resources',
      items: [
        { icon: Library, label: 'USC Library', path: '/student/usc-library' },
      ],
    },
  ];

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-gray-50">
      <PortalHeader wide={wide} role="student" profile={profile} mobileNavOpen={mobileNavOpen} onOpenNavigation={() => setMobileNavOpen(true)} onSignOut={handleSignOut} />

      <div className={`mx-auto flex w-full min-w-0 overflow-x-hidden ${wide ? 'max-w-[1920px]' : 'max-w-screen-2xl'}`}>
        <CollapsibleSidebar
          sections={sections}
          variant="student"
          mobileOpen={mobileNavOpen}
          onMobileOpenChange={setMobileNavOpen}
        />

        <main className="min-w-0 max-w-full flex-1 overflow-x-hidden p-4 transition-all duration-300 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
