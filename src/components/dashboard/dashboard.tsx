'use client';

import { useState, type ReactNode } from 'react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Col,
  Dropdown,
  Empty,
  Layout,
  Pagination,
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
  DatabaseOutlined,
  LogoutOutlined,
  ReloadOutlined,
  WarningOutlined,
  WifiOutlined,
} from '@ant-design/icons';
import Logo from '@/components/brand/logo';
import CylinderGauge from '@/components/dashboard/cylinder-gauge';
import RegisterDeviceButton from '@/components/dashboard/register-device-button';
import {
  PAGE_SIZES,
  refreshReadings,
  useLiveReadings,
  useReadings,
  type Cylinder,
  type ReadingsResult,
} from '@/hooks/use-cylinders';
import { formatDateTime, STATUS_META, STATUSES, type LevelStatus } from '@/utils/cylinder';

const { Header, Content } = Layout;

type View = 'grid' | 'table';

const STATUS_ICONS: Record<LevelStatus, ReactNode> = {
  critical: <AlertOutlined />,
  warning: <WarningOutlined />,
  ok: <CheckCircleOutlined />,
};

// The page each section is on, sent to the backend as ?page=&limit=
interface Paging {
  page: number;
  limit: number;
}

const FIRST_PAGE: Paging = { page: 1, limit: PAGE_SIZES[0] };

// Shortest time the refresh loader stays on screen (ms)
const MIN_REFRESH_MS = 500;

// All from the `total` of each status — the only numbers that cover every page.
// (No average: the browser only has the page on screen, not every cylinder.)
const getStatCards = (sections: Record<LevelStatus, ReadingsResult>) => [
  {
    title: 'Total cylinders',
    value: STATUSES.reduce((sum, s) => sum + sections[s].total, 0),
    icon: <DatabaseOutlined />,
    tint: 'bg-sky-50 text-sky-600',
  },
  { title: 'OK', value: sections.ok.total, icon: <CheckCircleOutlined />, tint: 'bg-emerald-50 text-emerald-600' },
  { title: 'Warning', value: sections.warning.total, icon: <WarningOutlined />, tint: 'bg-amber-50 text-amber-600' },
  { title: 'Critical', value: sections.critical.total, icon: <AlertOutlined />, tint: 'bg-red-50 text-red-600' },
];

const columns: TableColumnsType<Cylinder> = [
  {
    title: 'Device',
    dataIndex: 'name',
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
    render: (level: number, c) => <Progress percent={level} size="small" strokeColor={STATUS_META[c.status].color} />,
  },
  {
    title: 'Volume',
    dataIndex: 'ml',
    responsive: ['md'],
    render: (ml: number) => `${ml} ml`,
  },
  { title: 'Height', dataIndex: 'heightCm', responsive: ['lg'], render: (cm: number) => `${cm} cm` },
  { title: 'Sensor distance', dataIndex: 'distanceMm', responsive: ['lg'], render: (mm: number) => `${mm} mm` },
  {
    title: 'Updated',
    dataIndex: 'lastUpdated',
    responsive: ['xl'],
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

function CenteredState({ children }: { children: ReactNode }) {
  return <div className="flex min-h-48 items-center justify-center">{children}</div>;
}

// One status (critical / warning / ok): shows the page the backend sent, and uses its `total`
// to tell how many pages there are (so whether there's a next one).
function StatusSection({
  status,
  view,
  data,
  paging,
  onPagingChange,
  refreshing,
}: {
  status: LevelStatus;
  view: View;
  data: ReadingsResult;
  paging: Paging;
  onPagingChange: (paging: Paging) => void;
  refreshing: boolean; // the refresh button was pressed
}) {
  const meta = STATUS_META[status];
  const { cylinders, total, error, isLoading, isPageLoading, retry } = data;

  const pagination = {
    current: paging.page,
    pageSize: paging.limit,
    total,
    pageSizeOptions: PAGE_SIZES,
    showSizeChanger: true, // antd only shows it above 50 rows by default
    showTotal: (count: number, [from, to]: [number, number]) => `${from}–${to} of ${count}`,
    // a new page size → back to page 1
    onChange: (page: number, limit: number) => onPagingChange({ page: limit === paging.limit ? page : 1, limit }),
  };

  const body = () => {
    if (isLoading) {
      return (
        <CenteredState>
          <Spin />
        </CenteredState>
      );
    }
    if (error && !cylinders) {
      return (
        <Alert
          type="error"
          showIcon
          title={`Could not load the ${meta.title.toLowerCase()} cylinders`}
          description={error.message}
          action={<Button onClick={retry}>Retry</Button>}
        />
      );
    }
    if (!cylinders?.length) {
      return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={`No ${meta.title.toLowerCase()} cylinders`} />;
    }
    if (view === 'table') {
      return (
        <Table<Cylinder>
          rowKey="id"
          columns={columns}
          dataSource={cylinders} // just this page; `total` in pagination makes antd page on the server
          pagination={pagination}
          scroll={{ x: 'max-content' }}
        />
      );
    }
    return (
      <>
        <Row gutter={[16, 16]}>
          {cylinders.map((c) => (
            <Col key={c.id} xs={24} sm={12} lg={8}>
              <CylinderCard cylinder={c} />
            </Col>
          ))}
        </Row>
        <Pagination {...pagination} align="end" className="!mt-4" />
      </>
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
          <Badge count={total} showZero overflowCount={999} color={meta.color} />
        </span>
      }
    >
      {/* Refresh button, or this section changing page — socket updates refetch quietly */}
      <Spin spinning={refreshing || isPageLoading} description={refreshing ? 'Refreshing…' : undefined}>
        {body()}
      </Spin>
    </Card>
  );
}

export default function Dashboard({ username }: { username: string }) {
  const [view, setView] = useState<View>('grid');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [paging, setPaging] = useState<Record<LevelStatus, Paging>>({
    critical: FIRST_PAGE,
    warning: FIRST_PAGE,
    ok: FIRST_PAGE,
  });
  const sections: Record<LevelStatus, ReadingsResult> = {
    critical: useReadings('critical', paging.critical.page, paging.critical.limit),
    warning: useReadings('warning', paging.warning.page, paging.warning.limit),
    ok: useReadings('ok', paging.ok.page, paging.ok.limit),
  };
  const isLive = useLiveReadings();

  // Devices can move to another status while a page is open, so a status can shrink:
  // if its current page no longer exists, go to its last page (adjusting state while rendering).
  const outOfRange = STATUSES.filter((s) => {
    const lastPage = Math.max(1, Math.ceil(sections[s].total / paging[s].limit));
    return sections[s].cylinders && paging[s].page > lastPage;
  });
  if (outOfRange.length) {
    setPaging((prev) => {
      const next = { ...prev };
      for (const s of outOfRange) {
        next[s] = { ...prev[s], page: Math.max(1, Math.ceil(sections[s].total / prev[s].limit)) };
      }
      return next;
    });
  }

  const isLoading = STATUSES.some((s) => sections[s].isLoading);
  const failed = STATUSES.map((s) => sections[s].error).filter(Boolean);
  const total = STATUSES.reduce((sum, s) => sum + sections[s].total, 0);

  const refresh = async () => {
    setIsRefreshing(true);
    try {
      // at least MIN_REFRESH_MS, so a fast response doesn't make the loader just blink
      await Promise.all([refreshReadings(), new Promise((resolve) => setTimeout(resolve, MIN_REFRESH_MS))]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const renderSections = () => {
    if (isLoading) {
      return (
        <CenteredState>
          <Spin size="large" />
        </CenteredState>
      );
    }
    // Every status failed (e.g. server down) → one error instead of three
    if (failed.length === STATUSES.length) {
      return (
        <CenteredState>
          <Alert
            type="error"
            showIcon
            title="Could not load the readings"
            description={failed[0]?.message}
            action={<Button onClick={refresh}>Retry</Button>}
          />
        </CenteredState>
      );
    }
    if (!failed.length && !total) {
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
            view={view}
            data={sections[s]}
            paging={paging[s]}
            onPagingChange={(p) => setPaging((prev) => ({ ...prev, [s]: p }))}
            refreshing={isRefreshing}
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
          {getStatCards(sections).map((s) => (
            <Col key={s.title} xs={12} lg={6}>
              <Card variant="borderless" className="h-full shadow-sm" loading={isLoading}>
                <div className="flex items-center justify-between gap-2">
                  <Statistic title={s.title} value={s.value} />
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
          <Segmented
            value={view}
            onChange={(v) => setView(v as View)}
            options={[
              { value: 'grid', icon: <AppstoreOutlined />, title: 'Grid view' },
              { value: 'table', icon: <BarsOutlined />, title: 'Table view' },
            ]}
          />
        </div>

        {renderSections()}
      </Content>
    </Layout>
  );
}
