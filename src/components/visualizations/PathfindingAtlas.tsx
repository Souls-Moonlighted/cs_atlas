import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrickWall,
  Compass,
  Eraser,
  Flag,
  LayoutGrid,
  MapPin,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Trash2,
} from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';
import { VizFrame } from './VizFrame';

const COLS = 20;
const ROWS = 11;
const TOTAL_CELLS = COLS * ROWS;
const HEAVY_COST = 4;

type Algorithm = 'dijkstra' | 'astar';
type BrushMode = 'wall' | 'weight' | 'erase' | 'start' | 'target';
type CellKind = 'empty' | 'wall' | 'weight';
type SearchStatus = 'idle' | 'running' | 'found' | 'not-found';

interface Coord {
  c: number;
  r: number;
}

interface OpenEntry {
  idx: number;
  g: number;
  f: number;
  h: number;
  seq: number;
}

interface SearchState {
  status: SearchStatus;
  gScore: number[];
  cameFrom: number[];
  visited: Set<number>;
  visitedOrder: Map<number, number>;
  frontier: Set<number>;
  open: OpenEntry[];
  seqCounter: number;
  currentIdx: number | null;
  path: number[];
  pathSet: Set<number>;
  pathCost: number | null;
  maxDist: number;
}

const DEFAULT_START: Coord = { c: 2, r: 5 };
const DEFAULT_TARGET: Coord = { c: 17, r: 5 };

function toIdx(c: number, r: number): number {
  return r * COLS + c;
}

function toCoord(idx: number): Coord {
  return { c: idx % COLS, r: Math.floor(idx / COLS) };
}

function manhattan(a: Coord, b: Coord): number {
  return Math.abs(a.c - b.c) + Math.abs(a.r - b.r);
}

function createPresetGrid(): CellKind[] {
  const grid: CellKind[] = Array<CellKind>(TOTAL_CELLS).fill('empty');

  const walls: Array<[number, number]> = [
    // Barrier 1
    [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [6, 7], [6, 8],
    // Barrier 2 (forces winding route)
    [10, 4], [10, 5], [10, 6], [10, 7], [10, 8], [10, 9],
    // Barrier 3
    [14, 1], [14, 2], [14, 3], [14, 4], [14, 5], [14, 6], [14, 7],
    // Small lip to make heuristic shine
    [11, 4], [12, 4],
    [4, 2], [5, 2],
  ];

  const weights: Array<[number, number]> = [
    // Heavy ridge across top gap (cost 4)
    [6, 0], [7, 0], [8, 0], [9, 0],
    [7, 1], [8, 1], [9, 1], [10, 1],
    // Heavy marsh in central valley
    [7, 5], [8, 5], [9, 5],
    [7, 6], [8, 6], [9, 6],
    [8, 7], [9, 7],
    // Heavy ridge on lower bypass
    [11, 8], [12, 8], [13, 8],
    [12, 9], [13, 9],
    // Mud near right flank
    [15, 4], [15, 5], [15, 6],
    [16, 4], [16, 6],
    // Small patch near left bottom
    [4, 7], [5, 7], [5, 8],
  ];

  for (const [c, r] of walls) {
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      grid[toIdx(c, r)] = 'wall';
    }
  }
  for (const [c, r] of weights) {
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS) {
      const idx = toIdx(c, r);
      if (grid[idx] !== 'wall') grid[idx] = 'weight';
    }
  }

  grid[toIdx(DEFAULT_START.c, DEFAULT_START.r)] = 'empty';
  grid[toIdx(DEFAULT_TARGET.c, DEFAULT_TARGET.r)] = 'empty';
  return grid;
}

function createEmptyGrid(): CellKind[] {
  return Array<CellKind>(TOTAL_CELLS).fill('empty');
}

function createInitialSearchState(): SearchState {
  return {
    status: 'idle',
    gScore: Array<number>(TOTAL_CELLS).fill(Infinity),
    cameFrom: Array<number>(TOTAL_CELLS).fill(-1),
    visited: new Set<number>(),
    visitedOrder: new Map<number, number>(),
    frontier: new Set<number>(),
    open: [],
    seqCounter: 0,
    currentIdx: null,
    path: [],
    pathSet: new Set<number>(),
    pathCost: null,
    maxDist: 1,
  };
}

function reconstructPath(cameFrom: number[], startIdx: number, targetIdx: number): number[] {
  const path: number[] = [];
  let cur = targetIdx;
  const safety = TOTAL_CELLS + 2;
  let steps = 0;
  while (cur !== -1 && steps < safety) {
    path.push(cur);
    if (cur === startIdx) break;
    cur = cameFrom[cur];
    steps += 1;
  }
  if (path[path.length - 1] !== startIdx) return [];
  path.reverse();
  return path;
}

const DIRS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

function advanceSearch(
  prev: SearchState,
  grid: CellKind[],
  start: Coord,
  target: Coord,
  algorithm: Algorithm
): SearchState {
  if (prev.status === 'found' || prev.status === 'not-found') return prev;

  const startIdx = toIdx(start.c, start.r);
  const targetIdx = toIdx(target.c, target.r);

  const gScore = prev.gScore.slice();
  const cameFrom = prev.cameFrom.slice();
  const visited = new Set(prev.visited);
  const visitedOrder = new Map(prev.visitedOrder);
  const frontier = new Set(prev.frontier);
  const open = prev.open.slice();
  let seqCounter = prev.seqCounter;
  let maxDist = prev.maxDist;

  if (prev.status === 'idle') {
    const h0 = algorithm === 'astar' ? manhattan(start, target) : 0;
    gScore[startIdx] = 0;
    open.push({ idx: startIdx, g: 0, f: h0, h: h0, seq: seqCounter++ });
    frontier.add(startIdx);
  }

  // Pop the best unvisited node
  let bestPos = -1;
  while (open.length > 0) {
    bestPos = 0;
    for (let i = 1; i < open.length; i += 1) {
      const a = open[i];
      const b = open[bestPos];
      if (
        a.f < b.f ||
        (a.f === b.f && a.h < b.h) ||
        (a.f === b.f && a.h === b.h && a.seq < b.seq)
      ) {
        bestPos = i;
      }
    }
    const candidate = open.splice(bestPos, 1)[0];
    if (visited.has(candidate.idx)) continue;

    const currentIdx = candidate.idx;
    frontier.delete(currentIdx);
    visited.add(currentIdx);
    visitedOrder.set(currentIdx, visited.size);
    if (candidate.g > maxDist) maxDist = candidate.g;

    if (currentIdx === targetIdx) {
      const path = reconstructPath(cameFrom, startIdx, targetIdx);
      return {
        status: 'found',
        gScore,
        cameFrom,
        visited,
        visitedOrder,
        frontier,
        open,
        seqCounter,
        currentIdx,
        path,
        pathSet: new Set(path),
        pathCost: gScore[targetIdx],
        maxDist,
      };
    }

    const curCoord = toCoord(currentIdx);
    for (const [dc, dr] of DIRS) {
      const nc = curCoord.c + dc;
      const nr = curCoord.r + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nIdx = toIdx(nc, nr);
      if (visited.has(nIdx) || grid[nIdx] === 'wall') continue;

      const moveCost = grid[nIdx] === 'weight' ? HEAVY_COST : 1;
      const tentativeG = candidate.g + moveCost;
      if (tentativeG < gScore[nIdx]) {
        gScore[nIdx] = tentativeG;
        cameFrom[nIdx] = currentIdx;
        const h = algorithm === 'astar' ? manhattan({ c: nc, r: nr }, target) : 0;
        open.push({ idx: nIdx, g: tentativeG, f: tentativeG + h, h, seq: seqCounter++ });
        frontier.add(nIdx);
      }
    }

    return {
      status: open.length === 0 ? 'not-found' : 'running',
      gScore,
      cameFrom,
      visited,
      visitedOrder,
      frontier,
      open,
      seqCounter,
      currentIdx,
      path: [],
      pathSet: new Set<number>(),
      pathCost: null,
      maxDist,
    };
  }

  return {
    status: 'not-found',
    gScore,
    cameFrom,
    visited,
    visitedOrder,
    frontier,
    open,
    seqCounter,
    currentIdx: null,
    path: [],
    pathSet: new Set<number>(),
    pathCost: null,
    maxDist,
  };
}

function speedToIntervalMs(speed: number): number {
  // speed 1 -> 240ms, speed 10 -> 18ms
  const clamped = Math.max(1, Math.min(10, speed));
  return Math.round(258 - clamped * 24);
}

export function PathfindingAtlas() {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  const [grid, setGrid] = useState<CellKind[]>(() => createPresetGrid());
  const [start, setStart] = useState<Coord>(DEFAULT_START);
  const [target, setTarget] = useState<Coord>(DEFAULT_TARGET);
  const [algorithm, setAlgorithm] = useState<Algorithm>('astar');
  const [brush, setBrush] = useState<BrushMode>('wall');
  const [speed, setSpeed] = useState<number>(7);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [search, setSearch] = useState<SearchState>(() => createInitialSearchState());

  const dragModeRef = useRef<BrushMode | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  const resetPath = useCallback(() => {
    setIsPlaying(false);
    setSearch(createInitialSearchState());
  }, []);

  // Cleanup drag listener globally
  useEffect(() => {
    const endDrag = () => {
      dragModeRef.current = null;
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  }, []);

  // Animation loop — strictly cleaned up on pause, finish, param change, or unmount
  useEffect(() => {
    if (!isPlaying) return;
    if (search.status === 'found' || search.status === 'not-found') {
      setIsPlaying(false);
      return;
    }

    const timer = window.setInterval(() => {
      setSearch((prev) => advanceSearch(prev, grid, start, target, algorithm));
    }, speedToIntervalMs(speed));

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, speed, grid, start, target, algorithm, search.status]);

  const applyBrushAt = useCallback(
    (c: number, r: number, mode: BrushMode) => {
      const idx = toIdx(c, r);
      const startIdx = toIdx(start.c, start.r);
      const targetIdx = toIdx(target.c, target.r);

      if (mode === 'start') {
        if (idx === targetIdx) return;
        setStart({ c, r });
        setGrid((prev) => {
          if (prev[idx] === 'empty') return prev;
          const next = prev.slice();
          next[idx] = 'empty';
          return next;
        });
        resetPath();
        return;
      }

      if (mode === 'target') {
        if (idx === startIdx) return;
        setTarget({ c, r });
        setGrid((prev) => {
          if (prev[idx] === 'empty') return prev;
          const next = prev.slice();
          next[idx] = 'empty';
          return next;
        });
        resetPath();
        return;
      }

      if (idx === startIdx || idx === targetIdx) return;

      const targetKind: CellKind = mode === 'wall' ? 'wall' : mode === 'weight' ? 'weight' : 'empty';
      setGrid((prev) => {
        if (prev[idx] === targetKind) return prev;
        const next = prev.slice();
        next[idx] = targetKind;
        return next;
      });
      resetPath();
    },
    [resetPath, start.c, start.r, target.c, target.r]
  );

  const handleCellPointerDown = (c: number, r: number, e: React.PointerEvent) => {
    e.preventDefault();
    const idx = toIdx(c, r);
    const startIdx = toIdx(start.c, start.r);
    const targetIdx = toIdx(target.c, target.r);

    // Intuitive dragging directly on start/target nodes regardless of active brush
    if (idx === startIdx) {
      dragModeRef.current = 'start';
      return;
    }
    if (idx === targetIdx) {
      dragModeRef.current = 'target';
      return;
    }

    dragModeRef.current = brush;
    applyBrushAt(c, r, brush);
  };

  const handlePointerMoveGrid = (e: React.PointerEvent) => {
    const activeMode = dragModeRef.current;
    if (!activeMode) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el || !(el instanceof HTMLElement)) return;
    const cellEl = el.closest<HTMLElement>('[data-cell-c]');
    if (!cellEl || !gridRef.current?.contains(cellEl)) return;
    const c = Number(cellEl.dataset.cellC);
    const r = Number(cellEl.dataset.cellR);
    if (Number.isNaN(c) || Number.isNaN(r)) return;
    applyBrushAt(c, r, activeMode);
  };

  const handleStep = () => {
    setIsPlaying(false);
    setSearch((prev) => advanceSearch(prev, grid, start, target, algorithm));
  };

  const handlePlayToggle = () => {
    if (search.status === 'found' || search.status === 'not-found') {
      setSearch(createInitialSearchState());
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleAlgorithmChange = (nextAlgo: Algorithm) => {
    if (nextAlgo === algorithm) return;
    setAlgorithm(nextAlgo);
    resetPath();
  };

  const handleClearWalls = () => {
    setIsPlaying(false);
    setGrid(createEmptyGrid());
    setSearch(createInitialSearchState());
  };

  const handlePresetMaze = () => {
    setIsPlaying(false);
    setStart(DEFAULT_START);
    setTarget(DEFAULT_TARGET);
    setGrid(createPresetGrid());
    setSearch(createInitialSearchState());
  };

  const statusLabel = useMemo(() => {
    if (isPlaying && (search.status === 'idle' || search.status === 'running')) {
      return isVi ? 'Đang chạy' : 'Running';
    }
    switch (search.status) {
      case 'running':
        return isVi ? 'Tạm dừng' : 'Paused';
      case 'found':
        return isVi ? 'Đã tìm thấy' : 'Found';
      case 'not-found':
        return isVi ? 'Không có đường' : 'No path';
      default:
        return isVi ? 'Sẵn sàng' : 'Idle';
    }
  }, [isPlaying, isVi, search.status]);

  const statusTone =
    search.status === 'found'
      ? 'success'
      : search.status === 'not-found'
        ? 'danger'
        : isPlaying || search.status === 'running'
          ? 'active'
          : 'idle';

  const startIdx = toIdx(start.c, start.r);
  const targetIdx = toIdx(target.c, target.r);

  return (
    <VizFrame
      figNumber="01"
      title={
        isVi
          ? 'Mô phỏng tìm đường: Dijkstra vs. A*'
          : 'Pathfinding Demo: Dijkstra vs. A*'
      }
      subtitle={
        isVi
          ? 'Vẽ tường, thêm địa hình nặng (chi phí 4) hoặc kéo điểm đầu/đích để so sánh vùng tìm kiếm.'
          : 'Paint walls, place heavy terrain (cost 4), or drag start/target markers to compare search frontiers.'
      }
      legend={
        <div className="viz-legend-items">
          <span className="viz-legend-item">
            <span className="viz-swatch pf-sw-start" />
            {isVi ? 'Điểm đầu' : 'Start'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch pf-sw-target" />
            {isVi ? 'Đích' : 'Target'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch pf-sw-wall" />
            {isVi ? 'Tường' : 'Wall'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch pf-sw-weight" />
            {isVi ? 'Địa hình (×4)' : 'Heavy (×4)'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch pf-sw-frontier" />
            {isVi ? 'Biên (Frontier)' : 'Frontier'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch pf-sw-visited" />
            {isVi ? 'Đã duyệt' : 'Visited'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch pf-sw-path" />
            {isVi ? 'Đường ngắn nhất' : 'Shortest path'}
          </span>
        </div>
      }
      caption={
        isVi
          ? 'Với hàm ước lượng Manhattan chấp nhận được (admissible), A* hướng thẳng về đích trong khi vẫn đảm bảo tìm ra đường đi tối ưu theo trọng số.'
          : 'With an admissible Manhattan heuristic, A* steers toward the target while still guaranteeing the exact minimum-cost weighted path.'
      }
    >
      {/* Controls row */}
      <div className="viz-toolbar">
        <div className="viz-segmented" role="group" aria-label={isVi ? 'Chọn thuật toán' : 'Algorithm'}>
          <button
            type="button"
            className={`viz-seg-btn${algorithm === 'dijkstra' ? ' is-active' : ''}`}
            onClick={() => handleAlgorithmChange('dijkstra')}
          >
            Dijkstra
          </button>
          <button
            type="button"
            className={`viz-seg-btn${algorithm === 'astar' ? ' is-active' : ''}`}
            onClick={() => handleAlgorithmChange('astar')}
          >
            A* (Manhattan)
          </button>
        </div>

        <div className="viz-action-group">
          <button type="button" className="viz-btn viz-btn-primary" onClick={handlePlayToggle}>
            {isPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            <span>
              {isPlaying
                ? isVi
                  ? 'Tạm dừng'
                  : 'Pause'
                : search.status === 'found' || search.status === 'not-found'
                  ? isVi
                    ? 'Chạy lại'
                    : 'Replay'
                  : isVi
                    ? 'Chạy'
                    : 'Play'}
            </span>
          </button>
          <button
            type="button"
            className="viz-btn"
            onClick={handleStep}
            disabled={search.status === 'found' || search.status === 'not-found'}
          >
            <StepForward size={14} aria-hidden="true" />
            <span>{isVi ? 'Bước' : 'Step'}</span>
          </button>
          <button type="button" className="viz-btn" onClick={resetPath}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>{isVi ? 'Đặt lại đường' : 'Reset Path'}</span>
          </button>
        </div>
      </div>

      {/* Brush + maze + speed row */}
      <div className="viz-toolbar viz-toolbar-secondary">
        <div className="viz-brush-group" role="group" aria-label={isVi ? 'Công cụ vẽ' : 'Brush mode'}>
          <button
            type="button"
            className={`viz-chip${brush === 'wall' ? ' is-active' : ''}`}
            onClick={() => setBrush('wall')}
          >
            <BrickWall size={13} aria-hidden="true" />
            <span>{isVi ? 'Tường' : 'Wall'}</span>
          </button>
          <button
            type="button"
            className={`viz-chip${brush === 'weight' ? ' is-active' : ''}`}
            onClick={() => setBrush('weight')}
          >
            <Mountain size={13} aria-hidden="true" />
            <span>{isVi ? 'Nặng (4)' : 'Heavy (4)'}</span>
          </button>
          <button
            type="button"
            className={`viz-chip${brush === 'erase' ? ' is-active' : ''}`}
            onClick={() => setBrush('erase')}
          >
            <Eraser size={13} aria-hidden="true" />
            <span>{isVi ? 'Xóa' : 'Erase'}</span>
          </button>
          <button
            type="button"
            className={`viz-chip${brush === 'start' ? ' is-active' : ''}`}
            onClick={() => setBrush('start')}
          >
            <MapPin size={13} aria-hidden="true" />
            <span>{isVi ? 'Đầu' : 'Start'}</span>
          </button>
          <button
            type="button"
            className={`viz-chip${brush === 'target' ? ' is-active' : ''}`}
            onClick={() => setBrush('target')}
          >
            <Flag size={13} aria-hidden="true" />
            <span>{isVi ? 'Đích' : 'Target'}</span>
          </button>
        </div>

        <div className="viz-action-group">
          <button type="button" className="viz-btn viz-btn-subtle" onClick={handlePresetMaze}>
            <LayoutGrid size={13} aria-hidden="true" />
            <span>{isVi ? 'Mê cung mẫu' : 'Preset Maze'}</span>
          </button>
          <button type="button" className="viz-btn viz-btn-subtle" onClick={handleClearWalls}>
            <Trash2 size={13} aria-hidden="true" />
            <span>{isVi ? 'Xóa tường' : 'Clear Walls'}</span>
          </button>
          <label className="viz-slider-control">
            <span>{isVi ? 'Tốc độ' : 'Speed'}</span>
            <input
              type="range"
              min={1}
              max={10}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label={isVi ? 'Tốc độ mô phỏng' : 'Simulation speed'}
            />
          </label>
        </div>
      </div>

      {/* Telemetry */}
      <div className="viz-telemetry">
        <div className="viz-metric">
          <span className="viz-metric-label">{isVi ? 'Đã duyệt' : 'Visited'}</span>
          <span className="viz-metric-value">{search.visited.size}</span>
        </div>
        <div className="viz-metric">
          <span className="viz-metric-label">{isVi ? 'Biên (Frontier)' : 'Frontier'}</span>
          <span className="viz-metric-value">{search.frontier.size}</span>
        </div>
        <div className="viz-metric">
          <span className="viz-metric-label">{isVi ? 'Chi phí / Bước' : 'Cost / Steps'}</span>
          <span className="viz-metric-value">
            {search.pathCost !== null
              ? `${search.pathCost} / ${Math.max(0, search.path.length - 1)}`
              : '—'}
          </span>
        </div>
        <div className="viz-metric viz-metric-status">
          <span className="viz-metric-label">{isVi ? 'Trạng thái' : 'Status'}</span>
          <span className={`viz-status-pill is-${statusTone}`}>{statusLabel}</span>
        </div>
      </div>

      {/* Interactive Grid */}
      <div className="pf-grid-wrap">
        <div
          ref={gridRef}
          className="pf-grid"
          style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
          onPointerMove={handlePointerMoveGrid}
          role="grid"
          aria-label={isVi ? 'Lưới tìm đường 20x11' : '20 by 11 pathfinding grid'}
        >
          {grid.map((kind, idx) => {
            const c = idx % COLS;
            const r = Math.floor(idx / COLS);
            const isStart = idx === startIdx;
            const isTarget = idx === targetIdx;
            const isPath = search.pathSet.has(idx);
            const isCurrent = search.currentIdx === idx && search.status === 'running';
            const isVisited = search.visited.has(idx);
            const isFrontier = search.frontier.has(idx);

            const classes = ['pf-cell'];
            if (isStart) classes.push('is-start');
            else if (isTarget) classes.push('is-target');
            else if (kind === 'wall') classes.push('is-wall');
            else {
              if (kind === 'weight') classes.push('is-weight');
              if (isPath) classes.push('is-path');
              else if (isCurrent) classes.push('is-current');
              else if (isVisited) classes.push('is-visited');
              else if (isFrontier) classes.push('is-frontier');
            }

            // Subtle distance tint intensity for visited nodes
            let cellStyle: React.CSSProperties | undefined;
            if (isVisited && !isPath && !isStart && !isTarget && !isCurrent) {
              const ratio = Math.min(1, (search.gScore[idx] || 0) / Math.max(1, search.maxDist));
              cellStyle = { '--visit-depth': ratio.toFixed(2) } as React.CSSProperties;
            }

            const titleText = isStart
              ? `Start (${c}, ${r})`
              : isTarget
                ? `Target (${c}, ${r})`
                : `(${c}, ${r}) · cost ${kind === 'weight' ? HEAVY_COST : kind === 'wall' ? '∞' : 1}${
                    Number.isFinite(search.gScore[idx]) ? ` · g=${search.gScore[idx]}` : ''
                  }`;

            return (
              <div
                key={idx}
                className={classes.join(' ')}
                style={cellStyle}
                data-cell-c={c}
                data-cell-r={r}
                title={titleText}
                onPointerDown={(e) => handleCellPointerDown(c, r, e)}
                role="gridcell"
              >
                {isStart ? (
                  <Compass size={13} strokeWidth={2.4} aria-hidden="true" />
                ) : isTarget ? (
                  <Flag size={12} strokeWidth={2.4} aria-hidden="true" />
                ) : kind === 'weight' && !isPath ? (
                  <span className="pf-weight-label" aria-hidden="true">
                    4
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </VizFrame>
  );
}
