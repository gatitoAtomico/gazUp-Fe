'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getCookie, setCookie } from 'cookies-next/client';
import { isAxiosError } from 'axios';
import { Alert, Button, Form, Input, Spin } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import agent, { refreshToken } from '@/utils/agent';
import AuthShell from '@/components/auth/auth-shell';

const TWO_DAYS_IN_SECONDS = 2 * 24 * 60 * 60; // same as the backend refresh token

interface LoginValues {
  username: string;
  password: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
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

  const handleFinish = async ({ username, password }: LoginValues) => {
    setError('');
    setSubmitting(true);

    try {
      const { data } = await agent.auth.login(username, password);

      // save the tokens in cookies so the index page (server) can read them
      setCookie('jwt', data.response.jwt, { maxAge: TWO_DAYS_IN_SECONDS });
      setCookie('rfToken', data.response.refreshToken, { maxAge: TWO_DAYS_IN_SECONDS });

      // navigate to the index page after a successful login
      router.push('/');
    } catch (err) {
      setError(isAxiosError(err) ? (err.response?.data?.message ?? 'Cannot reach the server') : 'Login failed');
      setSubmitting(false);
    }
  };

  if (loader) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-50">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to check on your gas cylinders.">
      <Form<LoginValues> layout="vertical" size="large" requiredMark={false} onFinish={handleFinish}>
        <Form.Item label="Username" name="username" rules={[{ required: true, message: 'Please enter your username' }]}>
          <Input prefix={<UserOutlined className="text-slate-400" />} placeholder="Your username" autoComplete="username" />
        </Form.Item>

        <Form.Item label="Password" name="password" rules={[{ required: true, message: 'Please enter your password' }]}>
          <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="Your password" autoComplete="current-password" />
        </Form.Item>

        {error && <Alert type="error" title={error} showIcon className="mb-6" />}

        <Button type="primary" htmlType="submit" block loading={submitting}>
          Log in
        </Button>
      </Form>

      <p className="mt-6 text-center text-slate-500">
        No account yet?{' '}
        <Link href="/register" className="font-medium text-orange-600 hover:text-orange-500">
          Create one
        </Link>
      </p>
    </AuthShell>
  );
}
