// 平台临时默认模型（临时配置，后续会删除；撤销与清理步骤见 docs/05-交付说明与路线图.md）
//
// 说明：这是一份「临时」的默认访问钥匙，方便没有自带钥匙的访客直接试。安全约定：
//  - 明文钥匙从未写进仓库、数据库、日志或前端；这里只有 AES-256-GCM 的密文
//  - 解密密钥由服务端环境变量 APP_SECRET 派生（scrypt），没有 APP_SECRET 解不开；APP_SECRET 只在 Vercel 环境变量 / 本地 .env.local 里
//  - 接口与前端只会拿到模型名和服务地址，永远拿不到钥匙本身
//  - 用户连上自己的模型并设为默认后优先用用户自己的；只有用户一把钥匙都没有时才回落到这份「临时默认」
//
// 想撤掉：把下面 keyEnc 清空（或删掉本文件并去掉 lib/flow.js 里的引用）后重新部署即可；也可以设环境变量 QD_BUILTIN_OFF=1 先关掉开关。
// 2026-12-24 09:13 换过一次：原 Kimi（kimi-k2.7-code-highspeed）体验不好，换成 DeepSeek（deepseek-flash）。

export const BUILTIN_MODEL = {
  baseUrl: "https://api.deepseek.com/v1",
  model: "deepseek-flash",
  // 临时默认钥匙的密文（AES-256-GCM，密钥 = APP_SECRET 派生）
  keyEnc: "po81mbeiZT3OlBs1/hvIMiOJtjx/DEWTvfVYbT5tNUwXJxhr3XvkqOcTFEIIPNfWRRyJywQfvr3BDrCoUgqX"
};
