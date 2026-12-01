import { getBackendBase } from '@/lib/backend';
import { supabase } from '@/lib/supabase';


export type DemoCourseProvisionResult = {
  skipped?: boolean;
  reason?: string;
  studentCourseId?: string;
  sharedCourse?: {
    courseId: string;
    created: boolean;
    shared: boolean;
  };
  educatorCopy?: {
    courseId: string;
    created: boolean;
    shared: boolean;
  };
};

const pendingByUser = new Map<string, Promise<DemoCourseProvisionResult>>();

export async function ensureDemoCourse(): Promise<DemoCourseProvisionResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token || !session.user?.id) {
    throw new Error('Your session has expired. Please sign in again.');
  }

  const userId = session.user.id;
  const existing = pendingByUser.get(userId);
  if (existing) return existing;

  const request = (async () => {
    const response = await fetch(`${getBackendBase()}/api/demo-course/provision`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      cache: 'no-store',
    });
    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || 'The demonstration course could not be prepared.');
    }
    return response.json() as Promise<DemoCourseProvisionResult>;
  })();

  pendingByUser.set(userId, request);
  try {
    return await request;
  } catch (error) {
    pendingByUser.delete(userId);
    throw error;
  }
}
