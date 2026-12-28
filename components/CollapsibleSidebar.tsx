'use client';

import { ReactNode, useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { LucideIcon, Pin, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from './ui/sheet';

export interface NavItem {
  icon: LucideIcon;
  label: string;
  path: string;
  badge?: number;
  comingSoon?: boolean;
}
export interface AddButtonItem {
  type: 'add-button';
  label: string;
  onClick: () => void;
  icon?: LucideIcon;
}
export type NavSectionItem = NavItem | AddButtonItem | ReactNode;
export interface NavSection {
  title?: string;
  items: NavSectionItem[];
  collapsible?: boolean;
}
interface CollapsibleSidebarProps {
  sections: NavSection[];
  variant?: 'educator' | 'student';
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
}

export default function CollapsibleSidebar({
  sections,
  variant = 'educator',
  mobileOpen = false,
  onMobileOpenChange,
}: CollapsibleSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const previousFocus = useRef<HTMLElement | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('sidebar-pinned') === 'true') {
      setIsPinned(true);
      setIsExpanded(true);
    }
  }, []);
  useEffect(() => {
    onMobileOpenChange?.(false);
  }, [pathname, onMobileOpenChange]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const close = () => {
      if (media.matches) onMobileOpenChange?.(false);
    };
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, [onMobileOpenChange]);

  const navigate = (path: string) => {
    onMobileOpenChange?.(false);
    router.push(path);
  };
  const navigation = (expanded: boolean) => (
    <div className="flex-1 overflow-y-auto py-4">
      {sections.map((section, sectionIndex) => (
        <div key={sectionIndex} className={sectionIndex > 0 ? 'mt-6' : ''}>
          {section.title && expanded && (
            <h2 className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
              {section.title}
            </h2>
          )}
          <nav
            aria-label={section.title || `${variant} navigation`}
            className="space-y-1 px-2"
          >
            {section.items.map((item, index) => {
              if (
                typeof item === 'object' &&
                item !== null &&
                'icon' in item &&
                'path' in item
              ) {
                const nav = item as NavItem;
                const Icon = nav.icon;
                return (
                  <button
                    key={nav.path}
                    type="button"
                    aria-label={nav.label}
                    aria-current={pathname === nav.path ? 'page' : undefined}
                    title={!expanded ? nav.label : undefined}
                    onClick={() => navigate(nav.path)}
                    className={cn(
                      'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-maroon',
                      !expanded && 'justify-center',
                      pathname === nav.path
                        ? 'bg-brand-maroon text-white shadow-sm'
                        : nav.comingSoon
                          ? 'border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                          : 'text-gray-700 hover:bg-gray-100'
                    )}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {expanded && (
                      <>
                        <span className="min-w-0 flex-1 break-words text-sm font-medium">
                          {nav.label}
                        </span>
                        {nav.comingSoon && (
                          <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] text-amber-900">
                            Soon
                          </span>
                        )}
                        {Boolean(nav.badge && nav.badge > 0) && (
                          <span className="rounded-full bg-brand-yellow px-2 py-0.5 text-xs text-black">
                            {nav.badge}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              }
              if (
                typeof item === 'object' &&
                item !== null &&
                'type' in item &&
                item.type === 'add-button'
              ) {
                const add = item as AddButtonItem;
                const Icon = add.icon || Plus;
                return (
                  <button
                    key={`add-${index}`}
                    type="button"
                    aria-label={add.label}
                    title={!expanded ? add.label : undefined}
                    onClick={() => {
                      onMobileOpenChange?.(false);
                      add.onClick();
                    }}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 px-2 py-2.5 text-sm font-medium text-gray-600 hover:border-brand-maroon hover:bg-red-50 hover:text-brand-maroon"
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {expanded && add.label}
                  </button>
                );
              }
              return <div key={index}>{item as ReactNode}</div>;
            })}
          </nav>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <aside
        aria-label={`${variant} sidebar`}
        className={cn(
          'relative hidden min-h-[calc(100dvh-80px)] shrink-0 flex-col border-r border-gray-200 bg-white transition-[width] duration-200 lg:flex',
          isExpanded ? 'w-64' : 'w-16'
        )}
        onMouseEnter={() => {
          if (!isPinned) setIsExpanded(true);
        }}
        onMouseLeave={() => {
          if (!isPinned) setIsExpanded(false);
        }}
        onFocus={() => setIsExpanded(true)}
        onBlur={(event) => {
          if (!isPinned && !event.currentTarget.contains(event.relatedTarget))
            setIsExpanded(false);
        }}
      >
        <div className="flex justify-center border-b border-gray-100 py-2">
          <button
            type="button"
            aria-label={isPinned ? 'Unpin sidebar' : 'Pin sidebar'}
            aria-pressed={isPinned}
            onClick={() => {
              const next = !isPinned;
              setIsPinned(next);
              setIsExpanded(next);
              localStorage.setItem('sidebar-pinned', String(next));
            }}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-brand-maroon"
          >
            <Pin
              className={cn(
                'h-4 w-4',
                isPinned && 'fill-current text-brand-maroon'
              )}
            />
          </button>
        </div>
        {navigation(isExpanded)}
      </aside>
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          onOpenAutoFocus={() => {
            previousFocus.current = document.activeElement as HTMLElement;
          }}
          onCloseAutoFocus={(event) => {
            if (previousFocus.current?.isConnected) {
              event.preventDefault();
              previousFocus.current.focus();
            }
          }}
          id="mobile-portal-navigation"
          side="left"
          className="flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-0 p-0 [&>button]:flex [&>button]:h-11 [&>button]:w-11 [&>button]:items-center [&>button]:justify-center"
        >
          <SheetHeader className="border-b border-gray-200 px-4 py-6 pr-16 text-left">
            <SheetTitle>
              {variant === 'educator' ? 'Educator' : 'Student'} workspace
            </SheetTitle>
            <SheetDescription>
              Navigate your courses and tools.
            </SheetDescription>
          </SheetHeader>
          {navigation(true)}
        </SheetContent>
      </Sheet>
    </>
  );
}
