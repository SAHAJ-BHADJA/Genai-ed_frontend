'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeftRight, BookOpen, GraduationCap, Menu } from 'lucide-react';
import type { Profile } from '@/lib/supabase';
import { hasProfileRole } from '@/lib/profileRoles';
import ProfileAccountMenu from './ProfileAccountMenu';

interface PortalHeaderProps {
  role: 'educator' | 'student';
  wide?: boolean;
  profile?: Profile;
  mobileNavOpen: boolean;
  onOpenNavigation: () => void;
  onSignOut: () => Promise<void>;
}

export default function PortalHeader({
  role,
  wide = false,
  profile,
  mobileNavOpen,
  onOpenNavigation,
  onSignOut,
}: PortalHeaderProps) {
  const router = useRouter();
  const educator = role === 'educator';
  const canSwitch = educator || hasProfileRole(profile, 'educator');
  const Icon = educator ? GraduationCap : BookOpen;
  const portal = educator ? 'Educator' : 'Student';
  const target = educator ? 'student' : 'educator';
  const badge = (
    <>
      <Icon className="h-5 w-5 shrink-0" />
      <span className="min-w-0 text-left">
        <span className="block font-semibold">{portal} Portal</span>
        <span className="block text-xs text-black/65">
          {canSwitch ? 'Switch portal' : 'Current portal'}
        </span>
      </span>
      {canSwitch && (
        <ArrowLeftRight
          className="ml-auto h-4 w-4 shrink-0 text-black/65"
          aria-hidden="true"
        />
      )}
    </>
  );

  return (
    <header className="bg-brand-maroon px-3 py-3 text-white shadow-lg sm:px-6 sm:py-4">
      <div
        className={`mx-auto grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-4 ${wide ? 'max-w-[1920px]' : 'max-w-screen-2xl'}`}
      >
        <div className="order-1 flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenNavigation}
            aria-label="Open navigation"
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-portal-navigation"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-yellow lg:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white sm:h-12 sm:w-12">
            <span className="text-xs font-bold text-brand-maroon sm:text-sm">
              USC
            </span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold sm:text-xl">
              Cogitatis AI
            </p>
            <p className="hidden text-xs text-white/80 min-[380px]:block sm:text-sm">
              USC GenAI Learning Platform
            </p>
          </div>
        </div>
        {canSwitch ? (
          <button
            type="button"
            onClick={() => router.push(`/${target}/dashboard`)}
            aria-label={`Switch to ${target} workspace`}
            className="order-3 col-span-2 flex min-h-11 items-center gap-3 rounded-lg bg-brand-yellow px-4 py-2 text-sm text-black transition-colors hover:bg-brand-yellow-hover lg:order-2 lg:col-span-1 sm:px-5"
          >
            {badge}
          </button>
        ) : (
          <div
            aria-label="Current workspace: student"
            className="order-3 col-span-2 flex min-h-11 items-center gap-3 rounded-lg bg-brand-yellow px-4 py-2 text-sm text-black lg:order-2 lg:col-span-1 sm:px-5"
          >
            {badge}
          </div>
        )}
        <div className="order-2 justify-self-end lg:order-3">
          <ProfileAccountMenu
            profile={profile}
            fallbackName={portal}
            fallbackInitials={educator ? 'ED' : 'ST'}
            onSignOut={onSignOut}
          />
        </div>
      </div>
    </header>
  );
}
