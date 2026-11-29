import { FireFilled } from '@ant-design/icons';

// GazUP wordmark: flame badge + name. `light` is for dark backgrounds.
export default function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-orange-400 to-orange-600 text-lg text-white shadow-md shadow-orange-500/30">
        <FireFilled />
      </span>
      <span className={`text-xl font-bold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Gaz<span className="text-orange-500">UP</span>
      </span>
    </div>
  );
}
