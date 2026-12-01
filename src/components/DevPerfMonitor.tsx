import React from 'react';
import type { DevPerfSnapshot } from '../game/types';
import { GAME_VERSION_INFO } from '../game/version';

/**
 * Lightweight Developer-Only Performance Monitor.
 * Strictly disabled in normal gameplay; shown only when explicitly enabled via ?devperf=1
 * or explicit developer build toggle. Contains no cheats or admin commands.
 */
export const DevPerfMonitor: React.FC<{
  perf: DevPerfSnapshot;
  onClose?: () => void;
}> = ({ perf, onClose }) => {
  const fpsColor =
    perf.fps >= 50 ? 'text-[#7ef2b8]' : perf.fps >= 30 ? 'text-[#ffd86b]' : 'text-[#ff8570]';

  return (
    <aside
      data-testid="dev-perf-monitor"
      aria-label="Developer Performance Monitor"
      className="fixed bottom-24 left-4 z-30 w-64 rounded bg-[#070e15]/92 border border-[#5cb6ff]/50 px-3 py-2.5 text-[11px] text-[#dce8f2] font-mono-num shadow-xl pointer-events-auto"
    >
      <div className="flex items-center justify-between border-b border-[#5cb6ff]/25 pb-1 mb-1.5">
        <span className="text-[10px] uppercase tracking-wider font-bold text-[#7fd5ff]">
          DEV PERF · v{GAME_VERSION_INFO.semver}
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide developer performance monitor"
            className="text-[#9cb6c9] hover:text-white text-xs leading-none px-1 cursor-pointer"
          >
            ×
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        <div>
          FPS: <strong className={fpsColor}>{perf.fps}</strong>
        </div>
        <div>
          Frame: <strong>{perf.frameTimeMs.toFixed(1)}ms</strong>
        </div>
        <div>
          Calls: <strong>{perf.drawCalls}</strong>
        </div>
        <div>
          Tris: <strong>{perf.triangles.toLocaleString()}</strong>
        </div>
        <div>
          Geoms: <strong>{perf.geometries}</strong>
        </div>
        <div>
          Entities: <strong>{perf.activeEntities}</strong>
        </div>
        <div className="col-span-2">
          Memory:{' '}
          <strong>
            {perf.memoryMb !== null && perf.memoryLimitMb !== null
              ? `${perf.memoryMb} / ${perf.memoryLimitMb} MB`
              : 'N/A (browser unsupported)'}
          </strong>
        </div>
        <div className="col-span-2 text-[10px] text-[#a8c0d1] truncate">
          Scene: {perf.location} ({perf.region})
        </div>
        <div className="col-span-2 text-[10px] text-[#8be3b1] truncate">
          {perf.loadingStatus}
        </div>
      </div>
    </aside>
  );
};
