type EnvironmentSettings = {
  appEnv?: string;
  supabaseUrl?: string;
  expectedProjectRef?: string;
  productionProjectRef?: string;
};

export function validateEnvironment(settings: EnvironmentSettings) {
  const { appEnv, supabaseUrl, expectedProjectRef, productionProjectRef } = settings;
  if (!appEnv) return; // Existing deployments remain compatible until configured.
  if (!['local', 'dev', 'staging', 'production', 'test'].includes(appEnv)) {
    throw new Error('Invalid NEXT_PUBLIC_APP_ENV.');
  }
  if (appEnv === 'test') return;
  if (!supabaseUrl || !expectedProjectRef || !productionProjectRef) {
    throw new Error('Set Supabase URL, expected project ref and production project ref for this environment.');
  }
  if (new URL(supabaseUrl).hostname !== `${expectedProjectRef}.supabase.co`) {
    throw new Error('Supabase URL does not match the expected project.');
  }
  if ((appEnv === 'production') !== (expectedProjectRef === productionProjectRef)) {
    throw new Error('Supabase project is assigned to the wrong environment.');
  }
}
