import { ok, handle } from '@/lib/http.js';
import { TEMPLATES, TPL_ORDER, KINDS, KIND_ORDER } from '@/lib/templates.js';

export const dynamic = 'force-static';

// 模板是公开内容，不涉及任何用户数据
export const GET = handle(async () => {
  return ok({ templates: TEMPLATES, tplOrder: TPL_ORDER, kinds: KINDS, kindOrder: KIND_ORDER });
});
