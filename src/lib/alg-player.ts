/** Phần chạy trên trình duyệt của <AlgPlayer> (T18). */
import { CubeModel, encodeState, invertMove, invertMoves, parseMoves, type Move } from '../cube';
import { CubeView, YELLOW_TOP, isWebGLAvailable } from '../cube/view';

interface PlayerState {
  el: HTMLElement;
  moves: Move[];
  start: string;
  index: number;
  playing: boolean;
  speed: number;
  view: CubeView | null;
}

const SPEEDS = [1, 2, 0.5];
const BASE_MS = 320;
let mounted = false;

export function mountAlgPlayers() {
  if (mounted) return;
  mounted = true;
  const els = [...document.querySelectorAll<HTMLElement>('.alg-player')];
  if (!els.length) return;
  const gl = isWebGLAvailable();
  const states = new Map<HTMLElement, PlayerState>();

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const st = states.get(e.target as HTMLElement);
        if (!st) continue;
        if (e.isIntersecting) activate(st);
        else deactivate(st);
      }
    },
    { rootMargin: '200px 0px' },
  );

  for (const el of els) {
    const puzzle = el.dataset.puzzle;
    if (puzzle) {
      mountTwisty(el, puzzle);
      continue;
    }
    const size = Number(el.dataset.size ?? 3);
    const alg = el.dataset.alg ?? '';
    let moves: Move[];
    try {
      moves = parseMoves(alg, size);
    } catch {
      continue;
    }
    const startModel = new CubeModel(size).apply(
      el.dataset.setup ? parseMoves(el.dataset.setup, size) : invertMoves(moves),
    );
    const st: PlayerState = {
      el,
      moves,
      start: encodeState(startModel),
      index: 0,
      playing: false,
      speed: 0,
      view: null,
    };
    states.set(el, st);
    bindControls(st);
    render(st);
    if (gl) io.observe(el);
  }

  function activate(st: PlayerState) {
    if (st.view) return;
    const canvas = st.el.querySelector('canvas')!;
    canvas.hidden = false;
    const view = new CubeView(canvas, { interactive: false, keyboard: false, colors: YELLOW_TOP, duration: BASE_MS });
    view.setState(st.start);
    // Áp nhanh các bước đã đi trước khi player bị giải phóng
    if (st.index) view.applyInstant(st.moves.slice(0, st.index));
    view.duration = BASE_MS / SPEEDS[st.speed];
    view.on(() => {
      if (st.playing && !view.busy) step(st, 1);
    });
    st.view = view;
    (st.el.querySelector('.poster') as HTMLElement).hidden = true;
  }

  function deactivate(st: PlayerState) {
    if (!st.view) return;
    st.playing = false;
    st.view.dispose();
    st.view = null;
    st.el.querySelector('canvas')!.hidden = true;
    (st.el.querySelector('.poster') as HTMLElement).hidden = false;
    render(st);
  }

  function step(st: PlayerState, dir: 1 | -1) {
    if (dir === 1 && st.index >= st.moves.length) {
      st.playing = false;
      return render(st);
    }
    if (dir === -1 && st.index <= 0) return;
    const move = dir === 1 ? st.moves[st.index] : invertMove(st.moves[st.index - 1]);
    st.index += dir;
    if (st.view) st.view.move(move);
    if (st.index >= st.moves.length) st.playing = false;
    render(st);
  }

  function jump(st: PlayerState, to: number) {
    st.playing = false;
    st.index = to;
    if (st.view) {
      st.view.setState(st.start);
      if (to) st.view.applyInstant(st.moves.slice(0, to));
    }
    render(st);
  }

  function bindControls(st: PlayerState) {
    st.el.querySelector('.controls')!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b) return;
      switch (b.dataset.act) {
        case 'reset':
          return jump(st, 0);
        case 'end':
          return jump(st, st.moves.length);
        case 'back':
          st.playing = false;
          return step(st, -1);
        case 'forward':
          st.playing = false;
          return step(st, 1);
        case 'play':
          if (st.playing) {
            st.playing = false;
            return render(st);
          }
          if (st.index >= st.moves.length) jump(st, 0);
          st.playing = true;
          if (!st.view) activate(st);
          if (!st.view?.busy) step(st, 1);
          return render(st);
        case 'speed':
          st.speed = (st.speed + 1) % SPEEDS.length;
          b.textContent = `${SPEEDS[st.speed]}×`;
          if (st.view) st.view.duration = BASE_MS / SPEEDS[st.speed];
      }
    });
  }

  function render(st: PlayerState) {
    const spans = st.el.querySelectorAll<HTMLElement>('.moves span');
    spans.forEach((s, i) => {
      s.classList.toggle('done', i < st.index - 1);
      s.classList.toggle('now', i === st.index - 1);
    });
    const status = st.el.querySelector<HTMLElement>('[data-status]')!;
    status.textContent = `${status.dataset.step} ${st.index} ${status.dataset.of} ${st.moves.length}`;
    const play = st.el.querySelector<HTMLElement>('.play')!;
    play.textContent = st.playing ? `❚❚ ${play.dataset.pause}` : `▶ ${play.dataset.play}`;
  }
}

/** Pyraminx, Megaminx, Skewb, Square-1: dùng <twisty-player> của cubing.js. */
async function mountTwisty(el: HTMLElement, puzzle: string) {
  const ids: Record<string, string> = {
    pyraminx: 'pyraminx',
    megaminx: 'megaminx',
    skewb: 'skewb',
    'square-1': 'square1',
  };
  const stage = el.querySelector('.stage')!;
  const start = async () => {
    await import('cubing/twisty');
    const p = document.createElement('twisty-player');
    p.setAttribute('puzzle', ids[puzzle] ?? puzzle);
    p.setAttribute('alg', el.dataset.alg ?? '');
    if (el.dataset.setup) p.setAttribute('experimental-setup-alg', el.dataset.setup);
    else p.setAttribute('experimental-setup-anchor', 'end');
    p.setAttribute('background', 'none');
    p.setAttribute('control-panel', 'bottom-row');
    stage.append(p);
    el.querySelector('[data-status]')!.textContent = '';
  };
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      void start();
    }
  });
  io.observe(el);
}
