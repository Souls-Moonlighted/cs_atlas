import { useCallback, useEffect, useMemo, useState } from 'react';
import { Cpu, Layers, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';
import { VizFrame } from './VizFrame';

const ROWS = 6;
const COLS = 6;
const TOTAL_ELEMENTS = ROWS * COLS;
const CACHE_LINES = 4;
const LINE_SIZE = 4;
const HIT_CYCLES = 4;
const MISS_CYCLES = 100;

type TraversalOrder = 'row-major' | 'col-major';
type AccessOutcome = 'hit' | 'miss';

interface CacheLineSlot {
  lineIdx: number;
  valid: boolean;
  blockId: number | null;
  lastUpdatedStep: number;
  evictedBlockId: number | null;
}

interface AccessEvent {
  step: number;
  r: number;
  c: number;
  addr: number;
  blockId: number;
  lineIdx: number;
  offsetInLine: number;
  outcome: AccessOutcome;
  evictedBlockId: number | null;
}

interface SimState {
  stepIndex: number; // number of accesses completed (0..36)
  cache: CacheLineSlot[];
  cellOutcomes: Array<AccessOutcome | null>; // indexed by flat addr
  hits: number;
  misses: number;
  cycles: number;
  lastEvent: AccessEvent | null;
}

function buildOrder(mode: TraversalOrder): Array<{ r: number; c: number; addr: number }> {
  const seq: Array<{ r: number; c: number; addr: number }> = [];
  if (mode === 'row-major') {
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        seq.push({ r, c, addr: r * COLS + c });
      }
    }
  } else {
    for (let c = 0; c < COLS; c += 1) {
      for (let r = 0; r < ROWS; r += 1) {
        seq.push({ r, c, addr: r * COLS + c });
      }
    }
  }
  return seq;
}

function createInitialState(): SimState {
  return {
    stepIndex: 0,
    cache: Array.from({ length: CACHE_LINES }, (_, i) => ({
      lineIdx: i,
      valid: false,
      blockId: null,
      lastUpdatedStep: -1,
      evictedBlockId: null,
    })),
    cellOutcomes: Array<AccessOutcome | null>(TOTAL_ELEMENTS).fill(null),
    hits: 0,
    misses: 0,
    cycles: 0,
    lastEvent: null,
  };
}

function stepSim(prev: SimState, order: Array<{ r: number; c: number; addr: number }>): SimState {
  if (prev.stepIndex >= order.length) return prev;
  const { r, c, addr } = order[prev.stepIndex];
  const blockId = Math.floor(addr / LINE_SIZE);
  const lineIdx = blockId % CACHE_LINES;
  const offsetInLine = addr % LINE_SIZE;

  const currentSlot = prev.cache[lineIdx];
  const isHit = currentSlot.valid && currentSlot.blockId === blockId;
  const outcome: AccessOutcome = isHit ? 'hit' : 'miss';
  const evictedBlockId = !isHit && currentSlot.valid ? currentSlot.blockId : null;

  const nextCache = prev.cache.map((slot, idx) => {
    if (idx !== lineIdx) return { ...slot, evictedBlockId: null };
    return {
      lineIdx,
      valid: true,
      blockId,
      lastUpdatedStep: prev.stepIndex + 1,
      evictedBlockId,
    };
  });

  const nextOutcomes = prev.cellOutcomes.slice();
  nextOutcomes[addr] = outcome;

  const nextStep = prev.stepIndex + 1;
  return {
    stepIndex: nextStep,
    cache: nextCache,
    cellOutcomes: nextOutcomes,
    hits: prev.hits + (isHit ? 1 : 0),
    misses: prev.misses + (isHit ? 0 : 1),
    cycles: prev.cycles + (isHit ? HIT_CYCLES : MISS_CYCLES),
    lastEvent: {
      step: nextStep,
      r,
      c,
      addr,
      blockId,
      lineIdx,
      offsetInLine,
      outcome,
      evictedBlockId,
    },
  };
}

function speedToMs(speed: number): number {
  const clamped = Math.max(1, Math.min(10, speed));
  return Math.round(760 - clamped * 64);
}

export function CacheLocalityVisualizer() {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  const [mode, setMode] = useState<TraversalOrder>('row-major');
  const [speed, setSpeed] = useState<number>(6);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [sim, setSim] = useState<SimState>(() => createInitialState());

  const order = useMemo(() => buildOrder(mode), [mode]);
  const isFinished = sim.stepIndex >= order.length;

  const reset = useCallback(() => {
    setIsPlaying(false);
    setSim(createInitialState());
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    if (isFinished) {
      setIsPlaying(false);
      return;
    }

    const timer = window.setInterval(() => {
      setSim((prev) => stepSim(prev, order));
    }, speedToMs(speed));

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, isFinished, order, speed]);

  const handleModeChange = (nextMode: TraversalOrder) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setIsPlaying(false);
    setSim(createInitialState());
  };

  const handlePlayToggle = () => {
    if (isFinished) {
      setSim(createInitialState());
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleStep = () => {
    setIsPlaying(false);
    setSim((prev) => stepSim(prev, order));
  };

  const totalAccessed = sim.hits + sim.misses;
  const hitRate = totalAccessed > 0 ? (sim.hits / totalAccessed) * 100 : 0;

  // Map blockId -> resident cache line index
  const residentBlocks = useMemo(() => {
    const map = new Map<number, number>();
    for (const slot of sim.cache) {
      if (slot.valid && slot.blockId !== null) {
        map.set(slot.blockId, slot.lineIdx);
      }
    }
    return map;
  }, [sim.cache]);

  const active = sim.lastEvent;

  return (
    <VizFrame
      figNumber="02"
      title={
        isVi
          ? 'Mô phỏng bộ nhớ đệm L1: Row-Major vs. Column-Major'
          : 'L1 Cache Locality: Row-Major vs. Column-Major'
      }
      subtitle={
        isVi
          ? 'Ma trận 6×6 (36 phần tử) đọc qua L1 cache ánh xạ trực tiếp (4 dòng × 4 phần tử = 16 phần tử).'
          : 'A 6×6 matrix (36 elements) accessed through a direct-mapped L1 cache (4 lines × 4 elements = 16 elements).'
      }
      legend={
        <div className="viz-legend-items">
          <span className="viz-legend-item">
            <span className="viz-swatch cl-sw-hit" />
            {isVi ? 'L1 Hit (+4 chu kỳ)' : 'L1 Hit (+4 cycles)'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch cl-sw-miss" />
            {isVi ? 'RAM Miss (+100 chu kỳ)' : 'RAM Miss (+100 cycles)'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch cl-sw-active" />
            {isVi ? 'Phần tử đang đọc' : 'Active element'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch cl-sw-evict" />
            {isVi ? 'Dòng vừa bị đẩy (evict)' : 'Evicted line'}
          </span>
        </div>
      }
      caption={
        isVi
          ? 'Duyệt theo hàng khai thác tính cục bộ không gian: mỗi lần miss nạp liền 4 phần tử kế cận, cho tỉ lệ hit 75% (1.008 chu kỳ). Duyệt theo cột liên tục nhảy qua biên khối và gây xung đột dòng cache.'
          : 'Row-major traversal exploits spatial locality: each miss loads 4 contiguous elements, achieving a 75% hit rate (1,008 cycles). Column-major jumps across block boundaries and triggers frequent cache evictions.'
      }
    >
      <div className="viz-toolbar">
        <div className="viz-segmented" role="group" aria-label={isVi ? 'Thứ tự duyệt' : 'Traversal order'}>
          <button
            type="button"
            className={`viz-seg-btn${mode === 'row-major' ? ' is-active' : ''}`}
            onClick={() => handleModeChange('row-major')}
          >
            {isVi ? 'Row-Major (theo hàng)' : 'Row-Major'}
          </button>
          <button
            type="button"
            className={`viz-seg-btn${mode === 'col-major' ? ' is-active' : ''}`}
            onClick={() => handleModeChange('col-major')}
          >
            {isVi ? 'Column-Major (theo cột)' : 'Column-Major'}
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
                : isFinished
                  ? isVi
                    ? 'Chạy lại'
                    : 'Replay'
                  : isVi
                    ? 'Chạy'
                    : 'Play'}
            </span>
          </button>
          <button type="button" className="viz-btn" onClick={handleStep} disabled={isFinished}>
            <StepForward size={14} aria-hidden="true" />
            <span>{isVi ? 'Bước' : 'Step'}</span>
          </button>
          <button type="button" className="viz-btn" onClick={reset}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>{isVi ? 'Đặt lại' : 'Reset'}</span>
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
          <span className="viz-metric-label">{isVi ? 'Tiến độ' : 'Progress'}</span>
          <span className="viz-metric-value">
            {sim.stepIndex} / {TOTAL_ELEMENTS}
          </span>
        </div>
        <div className="viz-metric">
          <span className="viz-metric-label">Hits / Misses</span>
          <span className="viz-metric-value">
            <span className="cl-txt-hit">{sim.hits}</span>
            <span className="cl-txt-sep"> / </span>
            <span className="cl-txt-miss">{sim.misses}</span>
          </span>
        </div>
        <div className="viz-metric">
          <span className="viz-metric-label">{isVi ? 'Chu kỳ CPU' : 'CPU Cycles'}</span>
          <span className="viz-metric-value">{sim.cycles.toLocaleString()}</span>
        </div>
        <div className="viz-metric viz-metric-wide">
          <span className="viz-metric-label">
            {isVi ? 'Tỉ lệ Hit' : 'Hit Rate'} ({hitRate.toFixed(1)}%)
          </span>
          <div className="viz-progress-track" role="progressbar" aria-valuenow={Math.round(hitRate)} aria-valuemin={0} aria-valuemax={100}>
            <div className="viz-progress-fill" style={{ width: `${hitRate}%` }} />
          </div>
        </div>
      </div>

      {/* Active access readout */}
      <div className="cl-readout">
        {active ? (
          <>
            <div className="cl-readout-formula">
              <code>
                A[{active.r}][{active.c}]
              </code>
              <span className="cl-arrow">→</span>
              <span>
                {isVi ? 'địa chỉ' : 'addr'}{' '}
                <code>
                  {active.r}×6 + {active.c} = {active.addr}
                </code>
              </span>
              <span className="cl-arrow">→</span>
              <span>
                {isVi ? 'khối' : 'block'} <code>{active.blockId}</code> →{' '}
                {isVi ? 'dòng L1' : 'L1 line'} <code>{active.lineIdx}</code>
              </span>
            </div>
            <div
              key={active.step}
              className={`cl-badge ${active.outcome === 'hit' ? 'is-hit' : 'is-miss'}`}
            >
              {active.outcome === 'hit'
                ? `HIT · +${HIT_CYCLES} ${isVi ? 'chu kỳ' : 'cyc'}`
                : active.evictedBlockId !== null
                  ? `MISS · EVICT B${active.evictedBlockId} · +${MISS_CYCLES} ${isVi ? 'chu kỳ' : 'cyc'}`
                  : `MISS · +${MISS_CYCLES} ${isVi ? 'chu kỳ' : 'cyc'}`}
            </div>
          </>
        ) : (
          <div className="cl-readout-placeholder">
            <Cpu size={14} aria-hidden="true" />
            <span>
              {isVi
                ? 'Nhấn Chạy hoặc Bước để bắt đầu mô phỏng truy cập bộ nhớ.'
                : 'Press Play or Step to trace memory accesses through the L1 cache.'}
            </span>
          </div>
        )}
      </div>

      {/* Main split: Matrix + Direct-Mapped L1 Cache */}
      <div className="cl-layout">
        <div className="cl-panel">
          <div className="cl-panel-title">
            <Layers size={14} aria-hidden="true" />
            <span>{isVi ? 'Ma trận A[6][6]' : 'Matrix A[6][6]'}</span>
          </div>
          <div className="cl-matrix" role="grid" aria-label="6 by 6 matrix">
            {Array.from({ length: ROWS }, (_, r) =>
              Array.from({ length: COLS }, (_, c) => {
                const addr = r * COLS + c;
                const outcome = sim.cellOutcomes[addr];
                const isActive = active?.addr === addr;
                const classes = ['cl-cell'];
                if (isActive) classes.push('is-active');
                if (outcome === 'hit') classes.push('is-hit');
                else if (outcome === 'miss') classes.push('is-miss');
                return (
                  <div
                    key={addr}
                    className={classes.join(' ')}
                    title={`A[${r}][${c}] · addr=${addr} · block=${Math.floor(addr / LINE_SIZE)}`}
                  >
                    <span className="cl-cell-coord">
                      {r},{c}
                    </span>
                    <span className="cl-cell-addr">#{addr}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="cl-panel">
          <div className="cl-panel-title">
            <Cpu size={14} aria-hidden="true" />
            <span>
              {isVi
                ? 'Bộ nhớ đệm L1 (4 dòng × 4)'
                : 'Direct-Mapped L1 Cache (4 lines × 4)'}
            </span>
          </div>
          <div className="cl-cache-lines">
            {sim.cache.map((slot) => {
              const isTargeted = active?.lineIdx === slot.lineIdx;
              const isEvicted = isTargeted && slot.evictedBlockId !== null;
              const isHitLine = isTargeted && active?.outcome === 'hit';
              const isMissLine = isTargeted && active?.outcome === 'miss';
              const startAddr = slot.blockId !== null ? slot.blockId * LINE_SIZE : null;

              return (
                <div
                  key={slot.lineIdx}
                  className={`cl-line${isHitLine ? ' is-hit' : ''}${isMissLine ? ' is-miss' : ''}${
                    isEvicted ? ' is-evicted' : ''
                  }`}
                >
                  <div className="cl-line-meta">
                    <span className="cl-line-id">L{slot.lineIdx}</span>
                    <span className="cl-line-tag">
                      {slot.valid && slot.blockId !== null
                        ? `B${slot.blockId} [${startAddr}..${Math.min(
                            (startAddr ?? 0) + LINE_SIZE - 1,
                            TOTAL_ELEMENTS - 1
                          )}]`
                        : isVi
                          ? 'Trống'
                          : 'Empty'}
                    </span>
                    {isEvicted ? (
                      <span className="cl-evict-chip">
                        {isVi ? `đẩy B${slot.evictedBlockId}` : `evict B${slot.evictedBlockId}`}
                      </span>
                    ) : null}
                  </div>
                  <div className="cl-line-slots">
                    {Array.from({ length: LINE_SIZE }, (_, offset) => {
                      const elemAddr = startAddr !== null ? startAddr + offset : null;
                      const outOfBounds = elemAddr !== null && elemAddr >= TOTAL_ELEMENTS;
                      const isReadSlot =
                        isTargeted &&
                        active?.offsetInLine === offset &&
                        elemAddr === active.addr;
                      return (
                        <div
                          key={offset}
                          className={`cl-slot${elemAddr !== null && !outOfBounds ? ' is-filled' : ''}${
                            isReadSlot ? ' is-read' : ''
                          }${outOfBounds ? ' is-oob' : ''}`}
                        >
                          {elemAddr === null ? '—' : outOfBounds ? '·' : `#${elemAddr}`}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Linear RAM strip showing contiguous 4-element cache blocks */}
      <div className="cl-ram">
        <div className="cl-ram-label">
          {isVi
            ? 'Bộ nhớ RAM tuyến tính (chia khối 4 phần tử)'
            : 'Contiguous linear RAM (grouped by 4-element cache blocks)'}
        </div>
        <div className="cl-ram-blocks">
          {Array.from({ length: Math.ceil(TOTAL_ELEMENTS / LINE_SIZE) }, (_, blockId) => {
            const cachedLine = residentBlocks.get(blockId);
            const isBlockActive = active?.blockId === blockId;
            return (
              <div
                key={blockId}
                className={`cl-ram-block${cachedLine !== undefined ? ' is-cached' : ''}${
                  isBlockActive ? ' is-active' : ''
                }`}
                title={`Block ${blockId} -> L1 Line ${blockId % CACHE_LINES}`}
              >
                <div className="cl-ram-block-head">
                  <span>B{blockId}</span>
                  {cachedLine !== undefined ? <span className="cl-ram-line-tag">L{cachedLine}</span> : null}
                </div>
                <div className="cl-ram-block-cells">
                  {Array.from({ length: LINE_SIZE }, (_, offset) => {
                    const addr = blockId * LINE_SIZE + offset;
                    if (addr >= TOTAL_ELEMENTS) return null;
                    const isActiveAddr = active?.addr === addr;
                    return (
                      <span
                        key={addr}
                        className={`cl-ram-cell${isActiveAddr ? ' is-active' : ''}`}
                      >
                        {addr}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </VizFrame>
  );
}
