'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isAxiosError } from 'axios';
import { Alert, App, Button, Form, Input } from 'antd';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import agent from '@/utils/agent';
import AuthShell from '@/components/auth/auth-shell';

interface RegisterValues {
  username: string;
  password: string;
  confirm: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const { message } = App.useApp();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFinish = async ({ username, password }: RegisterValues) => {
    setError('');
    setSubmitting(true);

    try {
      await agent.auth.register(username, password);
      message.success('Account created — you can log in now');
      router.push('/login'); // account created → go log in
    } catch (err) {
      setError(isAxiosError(err) ? (err.response?.data?.message ?? 'Cannot reach the server') : 'Registration failed');
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Start monitoring your gas cylinders in minutes.">
      <Form<RegisterValues> layout="vertical" size="large" requiredMark={false} onFinish={handleFinish}>
        <Form.Item label="Username" name="username" rules={[{ required: true, message: 'Please choose a username' }]}>
          <Input prefix={<UserOutlined className="text-slate-400" />} placeholder="Choose a username" autoComplete="username" />
        </Form.Item>

        <Form.Item label="Password" name="password" rules={[{ required: true, message: 'Please choose a password' }]}>
          <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="Choose a password" autoComplete="new-password" />
        </Form.Item>

        <Form.Item
          label="Confirm password"
          name="confirm"
          dependencies={['password']}
          rules={[
            { required: true, message: 'Please repeat your password' },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || getFieldValue('password') === value
                  ? Promise.resolve()
                  : Promise.reject(new Error('Passwords do not match')),
            }),
          ]}
        >
          <Input.Password prefix={<LockOutlined className="text-slate-400" />} placeholder="Repeat your password" autoComplete="new-password" />
        </Form.Item>

        {error && <Alert type="error" title={error} showIcon className="mb-6" />}

        <Button type="primary" htmlType="submit" block loading={submitting}>
          Create account
        </Button>
      </Form>

      <p className="mt-6 text-center text-slate-500">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-orange-600 hover:text-orange-500">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
