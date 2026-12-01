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
  CheckCircleOutlined,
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
import { useCylinders, type Cylinder, type CylinderGroups } from '@/hooks/use-cylinders';
import { formatDateTime, STATUS_META, STATUSES, type LevelStatus } from '@/utils/cylinder';

const { Header, Content } = Layout;

const STATUS_ICONS: Record<LevelStatus, ReactNode> = {
  critical: <AlertOutlined />,
  warning: <WarningOutlined />,
  ok: <CheckCircleOutlined />,
};

const getStatCards = (groups: CylinderGroups | undefined, cylinders: Cylinder[] | undefined) => {
  const list = cylinders ?? [];
  const avg = list.length ? Math.round(list.reduce((sum, c) => sum + c.level, 0) / list.length) : undefined;
  return [
    { title: 'Total cylinders', value: list.length, suffix: '', icon: <DatabaseOutlined />, tint: 'bg-sky-50 text-sky-600' },
    { title: 'Average level', value: avg ?? '–', suffix: avg === undefined ? '' : '%', icon: <DashboardOutlined />, tint: 'bg-emerald-50 text-emerald-600' },
    { title: 'Warning', value: groups?.warning.length ?? 0, suffix: '', icon: <WarningOutlined />, tint: 'bg-amber-50 text-amber-600' },
    { title: 'Critical', value: groups?.critical.length ?? 0, suffix: '', icon: <AlertOutlined />, tint: 'bg-red-50 text-red-600' },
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
    render: (level: number, c) => <Progress percent={level} size="small" strokeColor={STATUS_META[c.status].color} />,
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
    title: 'Updated',
    dataIndex: 'lastUpdated',
    responsive: ['xl'],
    sorter: (a, b) => a.lastUpdated.localeCompare(b.lastUpdated),
    render: (iso: string) => <span className="text-slate-500">{formatDateTime(iso)}</span>,
  },
];

function CylinderCard({ cylinder }: { cylinder: Cylinder }) {
  const meta = STATUS_META[cylinder.status];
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
        <CylinderGauge level={cylinder.level} status={cylinder.status} />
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

// One category (critical / warning / ok) with its cylinders as cards or a table
function StatusSection({
  status,
  cylinders,
  total,
  view,
  searching,
}: {
  status: LevelStatus;
  cylinders: Cylinder[]; // after the search filter
  total: number; // before the search filter
  view: 'grid' | 'table';
  searching: boolean;
}) {
  const meta = STATUS_META[status];

  const body = () => {
    if (!cylinders.length) {
      return (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={searching && total ? 'No cylinders match your search' : `No ${meta.title.toLowerCase()} cylinders`}
        />
      );
    }
    if (view === 'table') {
      return (
        <Table<Cylinder>
          rowKey="id"
          columns={columns}
          dataSource={cylinders}
          pagination={{ pageSize: 6, showSizeChanger: false, hideOnSinglePage: true }}
          scroll={{ x: 'max-content' }}
        />
      );
    }
    return (
      <Row gutter={[16, 16]}>
        {[...cylinders]
          .sort((a, b) => a.level - b.level)
          .map((c) => (
            <Col key={c.id} xs={24} sm={12} lg={8}>
              <CylinderCard cylinder={c} />
            </Col>
          ))}
      </Row>
    );
  };

  return (
    <Card
      variant="borderless"
      className="shadow-sm"
      style={{ borderTop: `4px solid ${meta.color}` }}
      title={
        <span className="flex items-center gap-2">
          <span style={{ color: meta.color }}>{STATUS_ICONS[status]}</span>
          {meta.title}
          <Badge count={cylinders.length} showZero color={meta.color} />
        </span>
      }
    >
      {body()}
    </Card>
  );
}

function CenteredState({ children }: { children: ReactNode }) {
  return <div className="flex min-h-64 items-center justify-center">{children}</div>;
}

export default function Dashboard({ username }: { username: string }) {
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const { groups, cylinders, error, isLoading, isRefreshing, isLive, refresh } = useCylinders();

  const filteredGroups = useMemo(() => {
    if (!groups) return undefined;
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    const matches = (c: Cylinder) => [c.name, c.deviceId].some((field) => field.toLowerCase().includes(q));
    return Object.fromEntries(STATUSES.map((s) => [s, groups[s].filter(matches)])) as CylinderGroups;
  }, [groups, search]);

  const renderSections = () => {
    if (isLoading) {
      return (
        <CenteredState>
          <Spin size="large" />
        </CenteredState>
      );
    }
    if (error && !groups) {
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
    if (!groups || !filteredGroups || !cylinders?.length) {
      return (
        <Card variant="borderless" className="shadow-sm">
          <CenteredState>
            <Empty description="No readings yet — register a device with the + button and they'll show up here" />
          </CenteredState>
        </Card>
      );
    }
    return (
      <div className="flex flex-col gap-6">
        {STATUSES.map((s) => (
          <StatusSection
            key={s}
            status={s}
            cylinders={filteredGroups[s]}
            total={groups[s].length}
            view={view}
            searching={!!search.trim()}
          />
        ))}
      </div>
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
          {getStatCards(groups, cylinders).map((s) => (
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

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Typography.Title level={4} style={{ margin: 0 }}>
            Cylinders
          </Typography.Title>
          <div className="flex items-center gap-2">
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
        </div>

        {/* No overlay while refetching: live readings trigger refetches often, the reload icon spins instead */}
        {renderSections()}
      </Content>
    </Layout>
  );
}
