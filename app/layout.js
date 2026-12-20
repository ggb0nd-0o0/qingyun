export const metadata = {
  title: '青云 · AI 创作工坊',
  description: '把一句话，做成能用的东西：网页应用、PPT、文档、表格。'
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
