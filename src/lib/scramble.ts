/** Scramble chuẩn WCA (T15): bọc cubing.js, nạp lười để chỉ trang cần mới tải. */
export const SCRAMBLE_EVENTS = [
  { id: '222', label: '2×2', size: 2 },
  { id: '333', label: '3×3', size: 3 },
  { id: '444', label: '4×4', size: 4 },
  { id: '555', label: '5×5', size: 5 },
  { id: '666', label: '6×6', size: 6 },
  { id: '777', label: '7×7', size: 7 },
  { id: 'pyram', label: 'Pyraminx', size: null },
  { id: 'minx', label: 'Megaminx', size: null },
  { id: 'skewb', label: 'Skewb', size: null },
  { id: 'sq1', label: 'Square-1', size: null },
] as const;

export type ScrambleEventId = (typeof SCRAMBLE_EVENTS)[number]['id'];

export const cubeEvent = (size: number): ScrambleEventId => `${size}${size}${size}` as ScrambleEventId;

let configured = false;

export async function generateScramble(event: ScrambleEventId): Promise<string> {
  if (!configured) {
    configured = true;
    // Vite đổi tên file worker có hash → dùng cách nạp worker tương thích ngay từ đầu, bớt một lượt tải lỗi 404.
    const { setSearchDebug } = await import('cubing/search');
    setSearchDebug({
      logPerf: false,
      prioritizeEsbuildWorkaroundForWorkerInstantiation: true,
      showWorkerInstantiationWarnings: false,
    });
  }
  const { randomScrambleForEvent } = await import('cubing/scramble');
  return (await randomScrambleForEvent(event)).toString().replace(/\s+/g, ' ').trim();
}
