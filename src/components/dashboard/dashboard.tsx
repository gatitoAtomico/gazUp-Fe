'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Dropdown,
  Empty,
  Input,
  Layout,
  Progress,
  Row,
  Segmented,
  Spin,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
  type TableColumnsType,
} from 'antd';
import {
  AlertOutlined,
  AppstoreOutlined,
  BarsOutlined,
  ClockCircleOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  LogoutOutlined,
  ReloadOutlined,
  SearchOutlined,
  WarningOutlined,
  WifiOutlined,
} from '@ant-design/icons';
import Logo from '@/components/brand/logo';
import CylinderGauge from '@/components/dashboard/cylinder-gauge';
import RegisterDeviceButton from '@/components/dashboard/register-device-button';
import { useCylinders, type Cylinder } from '@/hooks/use-cylinders';
import { formatDateTime, getLevelStatus, STATUS_META, type LevelStatus } from '@/utils/cylinder';

const { Header, Content } = Layout;

const getStatCards = (cylinders: Cylinder[] | undefined) => {
  const list = cylinders ?? [];
  const avg = list.length ? Math.round(list.reduce((sum, c) => sum + c.level, 0) / list.length) : undefined;
  const critical = list.filter((c) => getLevelStatus(c.level) === 'critical').length;
  const low = list.filter((c) => getLevelStatus(c.level) === 'low').length;
  return [
    { title: 'Total cylinders', value: list.length, suffix: '', icon: <DatabaseOutlined />, tint: 'bg-sky-50 text-sky-600' },
    { title: 'Average level', value: avg ?? '–', suffix: avg === undefined ? '' : '%', icon: <DashboardOutlined />, tint: 'bg-emerald-50 text-emerald-600' },
    { title: 'Running low', value: low, suffix: '', icon: <WarningOutlined />, tint: 'bg-amber-50 text-amber-600' },
    { title: 'Refill now', value: critical, suffix: '', icon: <AlertOutlined />, tint: 'bg-red-50 text-red-600' },
  ];
};

const columns: TableColumnsType<Cylinder> = [
  {
    title: 'Device',
    dataIndex: 'name',
    sorter: (a, b) => a.name.localeCompare(b.name),
    render: (_, c) => (
      <div>
        <div className="font-medium text-slate-900">{c.name}</div>
        <div className="text-xs text-slate-400">{c.deviceId}</div>
      </div>
    ),
  },
  {
    title: 'Level',
    dataIndex: 'level',
    width: 220,
    sorter: (a, b) => a.level - b.level,
    defaultSortOrder: 'ascend',
    render: (level: number) => (
      <Progress percent={level} size="small" strokeColor={STATUS_META[getLevelStatus(level)].color} />
    ),
  },
  {
    title: 'Volume',
    dataIndex: 'ml',
    responsive: ['md'],
    sorter: (a, b) => a.ml - b.ml,
    render: (ml: number) => `${ml} ml`,
  },
  { title: 'Height', dataIndex: 'heightCm', responsive: ['lg'], render: (cm: number) => `${cm} cm` },
  { title: 'Sensor distance', dataIndex: 'distanceMm', responsive: ['lg'], render: (mm: number) => `${mm} mm` },
  {
    title: 'Status',
    key: 'status',
    filters: (Object.keys(STATUS_META) as LevelStatus[]).map((s) => ({ text: STATUS_META[s].label, value: s })),
    onFilter: (value, c) => getLevelStatus(c.level) === value,
    render: (_, c) => {
      const meta = STATUS_META[getLevelStatus(c.level)];
      return <Tag color={meta.tag}>{meta.label}</Tag>;
    },
  },
  {
    title: 'Updated',
    dataIndex: 'lastUpdated',
    responsive: ['xl'],
    sorter: (a, b) => a.lastUpdated.localeCompare(b.lastUpdated),
    render: (iso: string) => <span className="text-slate-500">{formatDateTime(iso)}</span>,
  },
];

function CylinderCard({ cylinder }: { cylinder: Cylinder }) {
  const meta = STATUS_META[getLevelStatus(cylinder.level)];
  return (
    <Card hoverable className="h-full" styles={{ body: { padding: 20 } }}>
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-semibold text-slate-900">{cylinder.name}</div>
          <div className="truncate text-xs text-slate-400">
            <WifiOutlined /> {cylinder.deviceId}
          </div>
        </div>
        <Tag color={meta.tag} className="!me-0 shrink-0">
          {meta.label}
        </Tag>
      </div>
      <div className="flex items-end justify-between">
        <CylinderGauge level={cylinder.level} />
        <div className="text-right text-xs text-slate-500">
          <div className="text-base font-semibold text-slate-800">{cylinder.ml} ml</div>
          <div>{cylinder.heightCm} cm height</div>
          <div>{cylinder.distanceMm} mm to sensor</div>
          <div className="mt-2">
            <ClockCircleOutlined /> {formatDateTime(cylinder.lastUpdated)}
          </div>
        </div>
      </div>
    </Card>
  );
}

function CenteredState({ children }: { children: ReactNode }) {
  return <div className="flex min-h-64 items-center justify-center">{children}</div>;
}

export default function Dashboard({ username }: { username: string }) {
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const { cylinders, error, isLoading, isRefreshing, isLive, refresh } = useCylinders();

  const filtered = useMemo(() => {
    const list = cylinders ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => [c.name, c.deviceId].some((field) => field.toLowerCase().includes(q)));
  }, [cylinders, search]);

  const alerts = useMemo(
    () => (cylinders ?? []).filter((c) => getLevelStatus(c.level) !== 'ok').sort((a, b) => a.level - b.level),
    [cylinders],
  );

  const renderCylinders = () => {
    if (isLoading) {
      return (
        <CenteredState>
          <Spin size="large" />
        </CenteredState>
      );
    }
    if (error && !cylinders) {
      return (
        <CenteredState>
          <Alert
            type="error"
            showIcon
            title="Could not load the readings"
            description={error.message}
            action={<Button onClick={refresh}>Retry</Button>}
          />
        </CenteredState>
      );
    }
    if (!cylinders?.length) {
      return (
        <CenteredState>
          <Empty description="No readings yet — register a device with the + button and they'll show up here" />
        </CenteredState>
      );
    }
    if (view === 'table') {
      return (
        <Table<Cylinder>
          rowKey="id"
          columns={columns}
          dataSource={filtered}
          pagination={{ pageSize: 6, showSizeChanger: false, showTotal: (total) => `${total} cylinders` }}
          scroll={{ x: 'max-content' }}
        />
      );
    }
    return filtered.length ? (
      <Row gutter={[16, 16]}>
        {filtered.map((c) => (
          <Col key={c.id} xs={24} sm={12} lg={8}>
            <CylinderCard cylinder={c} />
          </Col>
        ))}
      </Row>
    ) : (
      <Empty description="No cylinders match your search" />
    );
  };

  return (
    <Layout className="min-h-screen w-full !bg-slate-50">
      <Header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 !bg-white/90 !px-4 backdrop-blur sm:!px-8">
        <Logo />
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'user', label: <span className="text-slate-500">Signed in as {username}</span>, disabled: true },
              { type: 'divider' },
              { key: 'logout', danger: true, icon: <LogoutOutlined />, label: <a href="/logout">Log out</a> },
            ],
          }}
        >
          <button type="button" className="flex cursor-pointer items-center gap-2 rounded-full py-1 pr-3 pl-1 hover:bg-slate-100">
            <Avatar className="!bg-orange-500">{username.charAt(0).toUpperCase()}</Avatar>
            <span className="hidden font-medium text-slate-700 sm:inline">{username}</span>
          </button>
        </Dropdown>
      </Header>

      <Content className="mx-auto w-full max-w-7xl p-4 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Typography.Title level={2} style={{ margin: 0 }}>
              Hi, {username} 👋
            </Typography.Title>
            <Typography.Text type="secondary">
              Here&apos;s how your gas cylinders are doing ·{' '}
              {isLive ? <Badge status="processing" color="#10b981" text="Live" /> : <Badge status="default" text="Offline" />}
            </Typography.Text>
          </div>
          <div className="flex items-center gap-3">
            <Tooltip title="Refresh now">
              <Button
                shape="circle"
                size="large"
                icon={<ReloadOutlined spin={isRefreshing} />}
                aria-label="Refresh readings"
                onClick={refresh}
                disabled={isRefreshing}
              />
            </Tooltip>
            <RegisterDeviceButton />
          </div>
        </div>

        <Row gutter={[16, 16]} className="mb-6">
          {getStatCards(cylinders).map((s) => (
            <Col key={s.title} xs={12} lg={6}>
              <Card variant="borderless" className="h-full shadow-sm" loading={isLoading}>
                <div className="flex items-center justify-between gap-2">
                  <Statistic title={s.title} value={s.value} suffix={s.suffix} />
                  <span className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl sm:flex ${s.tint}`}>
                    {s.icon}
                  </span>
                </div>
              </Card>
            </Col>
          ))}
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} xl={17}>
            <Card
              variant="borderless"
              className="shadow-sm"
              title="Cylinders"
              extra={
                <div className="flex items-center gap-2 py-3">
                  <Input
                    allowClear
                    prefix={<SearchOutlined className="text-slate-400" />}
                    placeholder="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="!w-36 sm:!w-52"
                  />
                  <Segmented
                    value={view}
                    onChange={(v) => setView(v as 'grid' | 'table')}
                    options={[
                      { value: 'grid', icon: <AppstoreOutlined />, title: 'Grid view' },
                      { value: 'table', icon: <BarsOutlined />, title: 'Table view' },
                    ]}
                  />
                </div>
              }
            >
              {/* Spinner over the current cylinders while they're being refetched */}
              <Spin spinning={isRefreshing} description="Refreshing…">
                {renderCylinders()}
              </Spin>
            </Card>
          </Col>

          <Col xs={24} xl={7}>
            <Card
              variant="borderless"
              className="shadow-sm"
              loading={isLoading}
              title={
                <span className="flex items-center gap-2">
                  Needs attention <Badge count={alerts.length} color="#ef4444" />
                </span>
              }
            >
              {alerts.length ? (
                <ul className="-my-2 divide-y divide-slate-100">
                  {alerts.map((c) => {
                    const meta = STATUS_META[getLevelStatus(c.level)];
                    return (
                      <li key={c.id} className="py-3">
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-slate-800">{c.name}</span>
                          <span className="shrink-0 font-semibold" style={{ color: meta.color }}>
                            {c.level}%
                          </span>
                        </div>
                        <Progress percent={c.level} showInfo={false} size="small" strokeColor={meta.color} />
                        <div className="text-xs text-slate-400">
                          {c.deviceId} · {c.ml} ml left
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty
                  description={cylinders?.length ? 'All cylinders are well stocked' : 'Nothing to show yet'}
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              )}
            </Card>
          </Col>
        </Row>
      </Content>
    </Layout>
  );
}
