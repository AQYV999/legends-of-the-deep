import React from 'react';
import { getActiveSaveSlot, getSaveSlotStorageKeys } from '../game/saveSlots';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  confirmClear: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    confirmClear: false,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected runtime fault interrupted the voyage.',
      confirmClear: false,
    };
  }

  public componentDidCatch(error: Error): void {
    // Keep console telemetry minimal and clear for diagnostics
    console.error('[Legends of the Deep] UI ErrorBoundary caught:', error);
  }

  private handleDownloadSave = (): void => {
    try {
      const slotId = getActiveSaveSlot();
      const { primaryKey, backupKey } = getSaveSlotStorageKeys(slotId);
      const raw =
        window.localStorage.getItem(primaryKey) ||
        window.localStorage.getItem(backupKey);
      if (!raw) return;
      const blob = new Blob([raw], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `legends-of-the-deep-slot${slotId}-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // Safe no-op if storage or download is blocked
    }
  };

  private handleResetAndReload = (): void => {
    try {
      const slotId = getActiveSaveSlot();
      const { primaryKey, backupKey } = getSaveSlotStorageKeys(slotId);
      window.localStorage.removeItem(primaryKey);
      window.localStorage.removeItem(backupKey);
    } catch {
      // Safe no-op
    }
    window.location.reload();
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const activeSlot = getActiveSaveSlot();

    return (
      <div
        data-testid="error-boundary-fallback"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#060d14] text-[#f3e5c7] p-6"
      >
        <div className="parchment-panel rounded-lg w-full max-w-lg p-6 space-y-4 text-center">
          <div className="text-xs uppercase tracking-widest text-[#e06553] font-semibold">
            Voyage Recovery Mode · Slot {activeSlot}
          </div>
          <h1 className="font-display text-2xl font-bold text-[#f7e5be]">
            The Compass Needle Stalled
          </h1>
          <p className="text-xs text-[#d6cab2] leading-relaxed">
            An unexpected display error interrupted the interface. Your local voyage progress in Save
            Slot {activeSlot} remains preserved in browser storage.
          </p>
          <div className="bg-[#120e0b] border border-[#c89a4d]/30 rounded px-3 py-2 text-[11px] font-mono-num text-[#e9c894] break-words">
            {this.state.errorMessage}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#c98f2e] hover:bg-[#dfa43f] text-[#140e08] font-bold text-xs rounded cursor-pointer"
            >
              Reload Voyage
            </button>
            <button
              type="button"
              onClick={this.handleDownloadSave}
              className="px-4 py-2.5 bg-[#1d3a2f] hover:bg-[#254b3d] border border-[#4dd4a0]/45 text-[#a5f5d4] font-semibold text-xs rounded cursor-pointer"
            >
              Download Slot {activeSlot} Backup
            </button>
            {!this.state.confirmClear ? (
              <button
                type="button"
                onClick={() => this.setState({ confirmClear: true })}
                className="px-4 py-2.5 bg-[#4a1c19] hover:bg-[#662420] border border-[#d46055]/45 text-[#ffd8d1] font-semibold text-xs rounded cursor-pointer"
              >
                Clear Slot {activeSlot} &amp; Restart
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={this.handleResetAndReload}
                  className="px-4 py-2.5 bg-[#8f241d] hover:bg-[#a82b23] text-white font-bold text-xs rounded cursor-pointer"
                >
                  Confirm Clear Slot {activeSlot}
                </button>
                <button
                  type="button"
                  onClick={() => this.setState({ confirmClear: false })}
                  className="px-3 py-2.5 bg-[#231b14] border border-[#c89a4d]/40 text-[#d6cab2] text-xs rounded cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}
