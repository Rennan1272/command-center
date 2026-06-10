/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  assetPrefix: process.env.TAURI_ENV_TARGET_TRIPLE ? "" : undefined,
  trailingSlash: true,
};

export default nextConfig;
