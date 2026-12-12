/**
 * Máy trạng thái của Speed Timer (T14): giữ Space / chạm để chuẩn bị, thả để bắt đầu,
 * inspection 15 giây (luật WCA: quá 15 giây +2, quá 17 giây DNF), bấm bất kỳ để dừng.
 * Không phụ thuộc DOM: thời gian và sự kiện được truyền vào, để test được.
 */
import type { Penalty } from './stats';

export type TimerState = 'idle' | 'holding' | 'inspecting' | 'inspectHolding' | 'running' | 'stopped';

export const HOLD_MS = 300;
export const INSPECTION_MS = 15000;
export const INSPECTION_PLUS2_LIMIT = 17000;

export interface TimerResult {
  ms: number;
  penalty: Penalty;
}

export interface TimerOptions {
  inspection: boolean;
  now?: () => number;
}

export function inspectionPenalty(elapsed: number): Penalty {
  if (elapsed <= INSPECTION_MS) return 'none';
  return elapsed <= INSPECTION_PLUS2_LIMIT ? 'plus2' : 'dnf';
}

export class TimerController {
  state: TimerState = 'idle';
  inspection: boolean;
  private now: () => number;
  private pressedAt = 0;
  private inspectStart = 0;
  private runStart = 0;
  private pendingPenalty: Penalty = 'none';
  /** Gọi mỗi khi trạng thái đổi. */
  onChange: (state: TimerState) => void = () => {};
  /** Gọi khi một lượt giải kết thúc. */
  onResult: (result: TimerResult) => void = () => {};

  constructor(opts: TimerOptions) {
    this.inspection = opts.inspection;
    this.now = opts.now ?? (() => performance.now());
  }

  private set(state: TimerState) {
    this.state = state;
    this.onChange(state);
  }

  /** Đủ thời gian giữ (HOLD_MS) để thả ra là bắt đầu. */
  get ready(): boolean {
    return (this.state === 'holding' || this.state === 'inspectHolding') && this.now() - this.pressedAt >= HOLD_MS;
  }

  /** Thời gian đã chạy (ms) khi đang giải. */
  get elapsed(): number {
    return this.state === 'running' ? this.now() - this.runStart : 0;
  }

  /** Thời gian quan sát đã trôi (ms). */
  get inspectElapsed(): number {
    return this.state === 'inspecting' || this.state === 'inspectHolding' ? this.now() - this.inspectStart : 0;
  }

  /** Nhấn Space / chạm xuống. */
  press() {
    this.pressedAt = this.now();
    if (this.state === 'running') {
      const ms = this.now() - this.runStart;
      this.set('stopped');
      this.onResult({ ms, penalty: this.pendingPenalty });
    } else if (this.state === 'idle') {
      this.set('holding');
    } else if (this.state === 'inspecting') {
      this.set('inspectHolding');
    }
  }

  /** Thả Space / nhấc tay. */
  release() {
    const ok = this.ready;
    if (this.state === 'stopped') {
      this.set('idle');
    } else if (this.state === 'holding') {
      if (!ok) return this.set('idle');
      if (this.inspection) {
        this.inspectStart = this.now();
        this.set('inspecting');
      } else {
        this.startRun('none');
      }
    } else if (this.state === 'inspectHolding') {
      if (!ok) return this.set('inspecting');
      this.startRun(inspectionPenalty(this.now() - this.inspectStart));
    }
  }

  private startRun(penalty: Penalty) {
    this.pendingPenalty = penalty;
    this.runStart = this.now();
    this.set('running');
  }

  /** Hủy lượt đang quan sát / chuẩn bị (phím Esc). */
  cancel() {
    if (this.state === 'inspecting' || this.state === 'inspectHolding' || this.state === 'holding') this.set('idle');
  }
}
