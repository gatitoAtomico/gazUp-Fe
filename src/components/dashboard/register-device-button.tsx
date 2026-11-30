'use client';

import { useState } from 'react';
import { getCookie, setCookie } from 'cookies-next/client';
import { isAxiosError } from 'axios';
import { Alert, App, Button, Form, Input, Modal, Tooltip } from 'antd';
import { BarcodeOutlined, PlusOutlined, TagOutlined } from '@ant-design/icons';
import { mutate } from 'swr';
import agent, { type CreateDevicePayload } from '@/utils/agent';
import { READINGS_KEY } from '@/hooks/use-cylinders';

const TWO_DAYS_IN_SECONDS = 2 * 24 * 60 * 60; // same as the login page

// Round "+" button that opens a modal for registering a new device (POST /devices).
export default function RegisterDeviceButton() {
  const { message } = App.useApp();
  const [form] = Form.useForm<CreateDevicePayload>();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    setOpen(false);
    setError('');
    form.resetFields();
  };

  const handleFinish = async (values: CreateDevicePayload) => {
    setError('');

    // The auth cookies are set by the login page; the dashboard is only shown when they exist
    const jwt = getCookie('jwt');
    const rfToken = getCookie('rfToken');
    if (!jwt || !rfToken) {
      setError('Your session has expired — please log in again');
      return;
    }

    setSubmitting(true);
    try {
      const { data: device } = await agent.device.create(
        { deviceId: values.deviceId.trim(), name: values.name.trim() },
        jwt,
        rfToken,
        (newJwt) => setCookie('jwt', newJwt, { maxAge: TWO_DAYS_IN_SECONDS }), // keep the refreshed JWT
      );
      message.success(`Device "${device.name}" registered`);
      close();
      mutate(READINGS_KEY); // refetch the dashboard readings
    } catch (err) {
      setError(isAxiosError(err) ? (err.response?.data?.message ?? 'Cannot reach the server') : 'Could not register the device');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Tooltip title="Register a device">
        <Button
          type="primary"
          shape="circle"
          size="large"
          icon={<PlusOutlined />}
          aria-label="Register a device"
          onClick={() => setOpen(true)}
          className="shadow-md shadow-orange-500/30"
        />
      </Tooltip>

      <Modal
        title="Register a device"
        open={open}
        onCancel={close}
        okText="Register device"
        okButtonProps={{ htmlType: 'submit', loading: submitting, icon: <PlusOutlined /> }}
        destroyOnHidden
        // Render the modal body inside the Form so the OK button submits it
        modalRender={(dom) => (
          <Form<CreateDevicePayload>
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={handleFinish}
            clearOnDestroy
          >
            {dom}
          </Form>
        )}
      >
        <p className="mb-5 text-slate-500">Add the sensor attached to a gas cylinder so its level shows on your dashboard.</p>

        <Form.Item
          label="Device ID"
          name="deviceId"
          tooltip="The ID printed on the sensor attached to the cylinder"
          rules={[{ required: true, whitespace: true, message: 'Please enter the device ID' }]}
        >
          <Input prefix={<BarcodeOutlined className="text-slate-400" />} placeholder="e.g. GZ-00123" autoComplete="off" autoFocus />
        </Form.Item>

        <Form.Item
          label="Name"
          name="name"
          rules={[{ required: true, whitespace: true, message: 'Please give the device a name' }]}
        >
          <Input prefix={<TagOutlined className="text-slate-400" />} placeholder="e.g. Kitchen main" autoComplete="off" />
        </Form.Item>

        {error && <Alert type="error" title={error} showIcon />}
      </Modal>
    </>
  );
}
