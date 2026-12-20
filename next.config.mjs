/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // 接口全是 Node 运行时（需要 crypto / 流式响应）
  experimental: {}
};

export default nextConfig;
