/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // 测试时可用 QD_DIST_DIR 把构建产物放到别的目录，避免影响正在运行的开发服务
  distDir: process.env.QD_DIST_DIR || '.next'
};

export default nextConfig;
