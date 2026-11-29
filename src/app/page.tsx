import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import agent, { type User } from '@/utils/agent';

export default function Home() {
  return (
    <div className="flex justify-center p-4 text-center">
      {/* Reading cookies happens at request time, so it must sit behind Suspense */}
      <Suspense fallback={<p>Loading...</p>}>
        <Welcome />
      </Suspense>
    </div>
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
    const res = await agent.getUser(jwt, rfToken);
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

  return (
    <div>
      <p>This is the index page</p>
      <p className="mt-2 font-semibold">Welcome, {user.username}</p>
      <a href="/logout" className="mt-4 inline-block rounded bg-black px-4 py-2 text-white">
        Logout
      </a>
    </div>
  );
}
