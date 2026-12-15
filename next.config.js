/** @type {import('next').NextConfig} */
if (process.env.VERCEL && process.env.VERCEL_GIT_COMMIT_REF !== 'main' &&
    !['dev', 'staging', 'test'].includes(process.env.NEXT_PUBLIC_APP_ENV)) {
  throw new Error('Non-main Vercel builds require explicit dev/staging environment configuration.');
}

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  webpack: (config) => {
    config.module.rules.push({
      test: /socratic-stage-prompts[\\/].*\.md$/,
      type: 'asset/source',
    });

    return config;
  },
};

module.exports = nextConfig;
