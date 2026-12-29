/** @type {import('next').NextConfig} */
const nextConfig = {
  // The browser tests build into their own folder, so they never touch the dev server's .next
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
};

export default nextConfig;
