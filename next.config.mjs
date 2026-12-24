/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // 测试时可用 QD_DIST_DIR 把构建产物放到别的目录，避免影响正在运行的开发服务
  distDir: process.env.QD_DIST_DIR || '.next',
  // 这两个包带原生二进制 / 动态加载，交给 Node 直接 require，不打进服务端 bundle
  serverExternalPackages: ['esbuild', 'jsdom'],
  // 站点级安全响应头（生成物自己的严格策略由 lib/guard.js 注入到文件里，这里管应用本身）
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },              // 不猜类型，防脚本被当别的内容执行
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, // 分享链接里的 token 不随外链泄漏
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' } // 用不到这些系统权限
        ]
      },
      {
        // 只读分享页不该被搜索引擎收录
        source: '/s/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
      }
    ];
  }
};

export default nextConfig;
