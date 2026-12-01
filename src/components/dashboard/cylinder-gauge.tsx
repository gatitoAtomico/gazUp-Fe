import { STATUS_META, type LevelStatus } from '@/utils/cylinder';

const SIZES = {
  sm: { body: 'h-20 w-11 rounded-[14px]', valve: 'h-1.5 w-4', text: 'text-xs' },
  md: { body: 'h-28 w-16 rounded-[18px]', valve: 'h-2 w-6', text: 'text-sm' },
  lg: { body: 'h-44 w-24 rounded-[26px]', valve: 'h-3 w-9', text: 'text-lg' },
};

// A drawn gas cylinder whose fill height shows the gas level and colour shows the status.
export default function CylinderGauge({
  level,
  status,
  size = 'md',
}: {
  level: number;
  status: LevelStatus;
  size?: keyof typeof SIZES;
}) {
  const color = STATUS_META[status].color;
  const s = SIZES[size];

  return (
    <div className="flex flex-col items-center" role="img" aria-label={`Gas level ${level}%`}>
      {/* valve */}
      <div className={`${s.valve} rounded-t-md bg-slate-400`} />
      {/* body */}
      <div className={`relative ${s.body} overflow-hidden border-2 border-slate-200 bg-slate-50 shadow-inner`}>
        <div
          className="absolute inset-x-0 bottom-0 transition-[height] duration-700 ease-out"
          style={{ height: `${level}%`, background: `linear-gradient(180deg, ${color}cc, ${color})` }}
        />
        {/* glass highlight */}
        <div className="absolute inset-y-2 left-1.5 w-1.5 rounded-full bg-white/40" />
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`${s.text} rounded-full bg-white/85 px-1.5 font-semibold text-slate-800`}>{level}%</span>
        </div>
      </div>
    </div>
  );
}
