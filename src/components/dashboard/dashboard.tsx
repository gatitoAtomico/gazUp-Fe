'use client';

import { useMemo, useState } from 'react';
import {
  Avatar,
  Badge,
  Card,
  Col,
  Dropdown,
  Empty,
  Input,
  Layout,
  Progress,
  Row,
  Segmented,
  Statistic,
  Table,
  Tag,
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
  EnvironmentOutlined,
  LogoutOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import Logo from '@/components/brand/logo';
import CylinderGauge from '@/components/dashboard/cylinder-gauge';
import { mockCylinders, type Cylinder } from '@/data/mock-cylinders';
import { formatDateTime, getLevelStatus, STATUS_META, type LevelStatus } from '@/utils/cylinder';

const { Header, Content } = Layout;

const STAT_CARDS = (cylinders: Cylinder[]) => {
  const avg = Math.round(cylinders.reduce((sum, c) => sum + c.level, 0) / cylinders.length);
  const critical = cylinders.filter((c) => getLevelStatus(c.level) === 'critical').length;
  const low = cylinders.filter((c) => getLevelStatus(c.level) === 'low').length;
  return [
    { title: 'Total cylinders', value: cylinders.length, suffix: '', icon: <DatabaseOutlined />, tint: 'bg-sky-50 text-sky-600' },
    { title: 'Average level', value: avg, suffix: '%', icon: <DashboardOutlined />, tint: 'bg-emerald-50 text-emerald-600' },
    { title: 'Running low', value: low, suffix: '', icon: <WarningOutlined />, tint: 'bg-amber-50 text-amber-600' },
    { title: 'Refill now', value: critical, suffix: '', icon: <AlertOutlined />, tint: 'bg-red-50 text-red-600' },
  ];
};

const columns: TableColumnsType<Cylinder> = [
  {
    title: 'Cylinder',
    dataIndex: 'name',
    render: (_, c) => (
      <div>
        <div className="font-medium text-slate-900">{c.name}</div>
        <div className="text-xs text-slate-400">{c.id}</div>
      </div>
    ),
  },
  { title: 'Location', dataIndex: 'location', responsive: ['md'] },
  {
    title: 'Gas',
    dataIndex: 'gasType',
    responsive: ['lg'],
    render: (gas, c) => `${gas} · ${c.capacityKg} kg`,
    filters: ['Propane', 'Butane', 'LPG mix'].map((g) => ({ text: g, value: g })),
    onFilter: (value, c) => c.gasType === value,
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
            <EnvironmentOutlined /> {cylinder.location}
          </div>
        </div>
        <Tag color={meta.tag} className="!me-0 shrink-0">
          {meta.label}
        </Tag>
      </div>
      <div className="flex items-end justify-between">
        <CylinderGauge level={cylinder.level} />
        <div className="text-right text-xs text-slate-500">
          <div className="font-medium text-slate-700">{cylinder.gasType}</div>
          <div>{cylinder.capacityKg} kg tank</div>
          <div className="mt-2">
            <ClockCircleOutlined /> {formatDateTime(cylinder.lastUpdated)}
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function Dashboard({ username }: { username: string }) {
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');

  const cylinders = mockCylinders;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cylinders;
    return cylinders.filter((c) =>
      [c.name, c.location, c.id, c.gasType].some((field) => field.toLowerCase().includes(q)),
    );
  }, [cylinders, search]);

  const alerts = useMemo(
    () => cylinders.filter((c) => getLevelStatus(c.level) !== 'ok').sort((a, b) => a.level - b.level),
    [cylinders],
  );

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
            <Typography.Text type="secondary">Here&apos;s how your gas cylinders are doing.</Typography.Text>
          </div>
          <Tag color="default" className="!me-0">
            Demo data
          </Tag>
        </div>

        <Row gutter={[16, 16]} className="mb-6">
          {STAT_CARDS(cylinders).map((s) => (
            <Col key={s.title} xs={12} lg={6}>
              <Card variant="borderless" className="h-full shadow-sm">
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
              {view === 'grid' ? (
                filtered.length ? (
                  <Row gutter={[16, 16]}>
                    {filtered.map((c) => (
                      <Col key={c.id} xs={24} sm={12} lg={8}>
                        <CylinderCard cylinder={c} />
                      </Col>
                    ))}
                  </Row>
                ) : (
                  <Empty description="No cylinders match your search" />
                )
              ) : (
                <Table<Cylinder>
                  rowKey="id"
                  columns={columns}
                  dataSource={filtered}
                  pagination={{ pageSize: 6, showSizeChanger: false, showTotal: (total) => `${total} cylinders` }}
                  scroll={{ x: 'max-content' }}
                />
              )}
            </Card>
          </Col>

          <Col xs={24} xl={7}>
            <Card
              variant="borderless"
              className="shadow-sm"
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
                        <div className="text-xs text-slate-400">{c.location}</div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty description="All cylinders are well stocked" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </Card>
          </Col>
        </Row>
      </Content>
    </Layout>
  );
}
