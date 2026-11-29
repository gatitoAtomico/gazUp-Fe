'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isAxiosError } from 'axios';
import agent from '@/utils/agent';

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await agent.register(username, password);
      router.push('/login'); // account created → go log in
    } catch (err) {
      setError(isAxiosError(err) ? (err.response?.data?.message ?? 'Cannot reach the server') : 'Registration failed');
    }
  };

  return (
    <div className="w-full max-w-[800px] p-4">
      <h1 className="mb-4 text-2xl font-semibold">Register</h1>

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

        <button className="mt-2 rounded bg-black px-4 py-2 text-white">Register</button>
      </form>

      <p className="mt-4">
        Already have an account?{' '}
        <Link href="/login" className="underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
