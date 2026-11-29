'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getCookie, setCookie } from 'cookies-next/client';
import { isAxiosError } from 'axios';
import agent, { refreshToken } from '@/utils/agent';

const TWO_DAYS_IN_SECONDS = 2 * 24 * 60 * 60; // same as the backend refresh token

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loader, setLoader] = useState(true);

  // If the user still has a valid refresh token, skip the login form
  useEffect(() => {
    const rfToken = getCookie('rfToken');

    (rfToken ? refreshToken(rfToken) : Promise.reject(new Error('no refresh token')))
      .then((jwtToken) => {
        setCookie('jwt', jwtToken, { maxAge: TWO_DAYS_IN_SECONDS });
        router.push('/');
      })
      .catch(() => setLoader(false)); // no token, expired or invalid → show the form
  }, [router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const { data } = await agent.login(username, password);

      // save the tokens in cookies so the index page (server) can read them
      setCookie('jwt', data.response.jwt, { maxAge: TWO_DAYS_IN_SECONDS });
      setCookie('rfToken', data.response.refreshToken, { maxAge: TWO_DAYS_IN_SECONDS });

      // navigate to the index page after a successful login
      router.push('/');
    } catch (err) {
      setError(isAxiosError(err) ? (err.response?.data?.message ?? 'Cannot reach the server') : 'Login failed');
    }
  };

  if (loader) return <p className="p-4">Loading...</p>;

  return (
    <div className="relative w-full max-w-[800px] p-4">
      <h1 className="mb-4 text-2xl font-semibold">Log in</h1>

      <form onSubmit={handleSubmit} className="flex max-w-[860px] flex-col gap-2">
        <label htmlFor="username">Username</label>
        <input
          type="text"
          name="username"
          id="username"
          required
          onChange={(e) => setUsername(e.target.value)}
          className="rounded border border-zinc-300 px-3 py-2"
        />

        <label htmlFor="password">Password</label>
        <input
          type="password"
          name="password"
          id="password"
          required
          onChange={(e) => setPassword(e.target.value)}
          className="rounded border border-zinc-300 px-3 py-2"
        />

        {error && <p className="text-red-600">{error}</p>}

        <button className="mt-2 rounded bg-black px-4 py-2 text-white">Log in</button>
      </form>

      <p className="mt-4">
        No account?{' '}
        <Link href="/register" className="underline">
          Register
        </Link>
      </p>
    </div>
  );
}
