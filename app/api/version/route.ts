import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({
    commit: process.env.VERCEL_GIT_COMMIT_SHA || process.env.GIT_COMMIT_SHA || 'local',
    environment: process.env.NEXT_PUBLIC_APP_ENV || 'unconfigured',
    supabaseProjectRef: process.env.NEXT_PUBLIC_EXPECTED_SUPABASE_PROJECT_REF || 'unconfigured',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
