import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Spin } from 'antd';
import agent, { type User } from '@/utils/agent';
import Dashboard from '@/components/dashboard/dashboard';

export default function Home() {
  return (
    // Reading cookies happens at request time, so it must sit behind Suspense
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-slate-50">
          <Spin size="large" />
        </div>
      }
    >
      <Welcome />
    </Suspense>
  );
}

async function Welcome() {
  const cookieStore = await cookies();
  const jwt = cookieStore.get('jwt')?.value;
  const rfToken = cookieStore.get('rfToken')?.value;

  // Not logged in → go to the login page
  if (!jwt || !rfToken) {
    redirect('/login');
  }

  let user: User | null = null;
  try {
    const res = await agent.auth.getUser(jwt, rfToken);
    user = res.data;
  } catch {
    // e.g. refresh token expired or invalid
    user = null;
  }

  // redirect() must be called outside try/catch (it works by throwing)
  // Session is no longer valid → clear the cookies (via /logout) and go to login
  if (!user) {
    redirect('/logout');
  }

  return <Dashboard username={user.username} />;
}
