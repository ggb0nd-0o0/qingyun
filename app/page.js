import { redirect } from 'next/navigation';

// 界面是一份免构建的静态前端（public/app.html），首页直接转过去
export default function Page() {
  redirect('/app.html');
}
