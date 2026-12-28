import { useMemo, useState, type FormEvent } from 'react';
import { Minus, Plus, RotateCcw, Search } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';
import { VizFrame } from './VizFrame';

interface ServerNode {
  id: string;
  label: string;
  colorIndex: number;
}

interface VirtualNode {
  id: string;
  serverId: string;
  serverLabel: string;
  vIndex: number;
  angle: number;
  colorIndex: number;
}

interface MappedKey {
  key: string;
  angle: number;
  owner: VirtualNode;
  moved: boolean;
}

interface ReassignmentStats {
  movedCount: number;
  totalCount: number;
  action: string;
}

const INITIAL_SERVERS: ServerNode[] = [
  { id: 'S1', label: 'S1', colorIndex: 0 },
  { id: 'S2', label: 'S2', colorIndex: 1 },
  { id: 'S3', label: 'S3', colorIndex: 2 },
];

const INITIAL_KEYS: string[] = [
  'user:101',
  'session:a4',
  'cart:88',
  'img:logo',
  'feed:home',
  'auth:jwt',
  'doc:42',
  'pay:tx9',
  'api:v2',
  'cache:top',
  'msg:77',
  'log:eu',
  'pref:ui',
  'idx:en',
];

const MAX_SERVERS = 6;

const SVG_SIZE = 460;
const CX = 230;
const CY = 230;
const RING_R = 138;
const KEY_R = 104;
const LOOKUP_R = 121;
const DEG_LBL_R = 82;
const VNODE_LBL_R = 166;
const LBL_BOX_W = 31;
const LBL_BOX_H = 13;

interface LabelPlacement {
  x: number;
  y: number;
  nudged: boolean;
}

/** Places vnode labels outside the ring with iterative box-relaxation to prevent overlaps. */
function computeVnodeLabelPositions(vnodes: VirtualNode[]): Map<string, LabelPlacement> {
  const items = vnodes.map((vn) => {
    const p = polarToCartesian(CX, CY, VNODE_LBL_R, vn.angle);
    const norm = ((vn.angle % 360) + 360) % 360;
    const isRight = norm > 20 && norm < 160;
    const isLeft = norm > 200 && norm < 340;
    const cx = isRight ? p.x + LBL_BOX_W / 2 : isLeft ? p.x - LBL_BOX_W / 2 : p.x;
    return { id: vn.id, baseX: cx, baseY: p.y, cx, cy: p.y };
  });

  for (let iter = 0; iter < 60; iter += 1) {
    let moved = false;
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const a = items[i];
        const b = items[j];
        const dx = b.cx - a.cx;
        const dy = b.cy - a.cy;
        const ox = LBL_BOX_W + 3 - Math.abs(dx);
        const oy = LBL_BOX_H + 2 - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          moved = true;
          if (Math.abs(a.cx - CX) > Math.abs(a.cy - CY) * 0.7 || oy < ox) {
            const sign = dy >= 0 ? 1 : -1;
            const shift = oy / 2 + 0.5;
            a.cy -= sign * shift;
            b.cy += sign * shift;
          } else {
            const sign = dx >= 0 ? 1 : -1;
            const shift = ox / 2 + 0.5;
            a.cx -= sign * shift;
            b.cx += sign * shift;
          }
        }
      }
    }

    for (const it of items) {
      const dx = it.cx - CX;
      const dy = it.cy - CY;
      const dist = Math.hypot(dx, dy) || 1;
      const minDist = VNODE_LBL_R - 4;
      if (dist < minDist) {
        it.cx = CX + (dx / dist) * minDist;
        it.cy = CY + (dy / dist) * minDist;
      }
      it.cx = Math.max(LBL_BOX_W / 2 + 6, Math.min(SVG_SIZE - LBL_BOX_W / 2 - 6, it.cx));
      it.cy = Math.max(LBL_BOX_H / 2 + 6, Math.min(SVG_SIZE - LBL_BOX_H / 2 - 6, it.cy));
    }

    if (!moved) break;
  }

  const out = new Map<string, LabelPlacement>();
  for (const it of items) {
    out.set(it.id, {
      x: it.cx,
      y: it.cy,
      nudged: Math.hypot(it.cx - it.baseX, it.cy - it.baseY) > 1.5,
    });
  }
  return out;
}

/** Deterministic FNV-1a 32-bit hash mapped to [0, 360) degrees */
function hashToAngle(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const unsigned = hash >>> 0;
  // Golden-angle mixing helps tiny strings like S1#1 spread cleanly
  const mixed = ((unsigned ^ (unsigned >>> 16)) * 0x45d9f3b) >>> 0;
  return Number((((mixed >>> 0) / 0x100000000) * 360).toFixed(1));
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeClockwiseArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const delta = (endDeg - startDeg + 360) % 360;
  if (delta === 0) return '';
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = delta > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(
    2
  )} ${end.y.toFixed(2)}`;
}

function buildVirtualNodes(servers: ServerNode[], vnodeCount: number): VirtualNode[] {
  const vnodes: VirtualNode[] = [];
  for (const s of servers) {
    for (let v = 1; v <= vnodeCount; v += 1) {
      const id = `${s.id}#${v}`;
      vnodes.push({
        id,
        serverId: s.id,
        serverLabel: s.label,
        vIndex: v,
        angle: hashToAngle(`vnode:${s.id}:${v}`),
        colorIndex: s.colorIndex,
      });
    }
  }
  vnodes.sort((a, b) => a.angle - b.angle);
  return vnodes;
}

function findOwner(angle: number, sortedVnodes: VirtualNode[]): VirtualNode {
  for (const v of sortedVnodes) {
    if (v.angle >= angle) return v;
  }
  return sortedVnodes[0];
}

function mapKeys(keys: string[], vnodes: VirtualNode[], prevOwners?: Map<string, string>): MappedKey[] {
  return keys.map((key) => {
    const angle = hashToAngle(`key:${key}`);
    const owner = findOwner(angle, vnodes);
    const previousServer = prevOwners?.get(key);
    return {
      key,
      angle,
      owner,
      moved: previousServer !== undefined && previousServer !== owner.serverId,
    };
  });
}

function ownerMapFromServers(keys: string[], servers: ServerNode[], vnodeCount: number): Map<string, string> {
  const vnodes = buildVirtualNodes(servers, vnodeCount);
  const map = new Map<string, string>();
  for (const key of keys) {
    const owner = findOwner(hashToAngle(`key:${key}`), vnodes);
    map.set(key, owner.serverId);
  }
  return map;
}

export function ConsistentHashRing() {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  const [servers, setServers] = useState<ServerNode[]>(INITIAL_SERVERS);
  const [vnodeCount, setVnodeCount] = useState<number>(2);
  const [keys, setKeys] = useState<string[]>(INITIAL_KEYS);
  const [keyInput, setKeyInput] = useState<string>('');
  const [activeKey, setActiveKey] = useState<string | null>(INITIAL_KEYS[0]);
  const [lookupSeq, setLookupSeq] = useState<number>(1);
  const [selectedServerId, setSelectedServerId] = useState<string | null>(null);
  const [movedKeys, setMovedKeys] = useState<Set<string>>(() => new Set());
  const [stats, setStats] = useState<ReassignmentStats>({
    movedCount: 0,
    totalCount: INITIAL_KEYS.length,
    action: '',
  });

  const vnodes = useMemo(() => buildVirtualNodes(servers, vnodeCount), [servers, vnodeCount]);
  const labelPositions = useMemo(() => computeVnodeLabelPositions(vnodes), [vnodes]);

  const mappedKeys = useMemo(() => {
    return keys.map((key) => {
      const angle = hashToAngle(`key:${key}`);
      const owner = findOwner(angle, vnodes);
      return {
        key,
        angle,
        owner,
        moved: movedKeys.has(key),
      };
    });
  }, [keys, vnodes, movedKeys]);

  const distribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of servers) counts.set(s.id, 0);
    for (const mk of mappedKeys) {
      counts.set(mk.owner.serverId, (counts.get(mk.owner.serverId) ?? 0) + 1);
    }
    return servers.map((s) => {
      const count = counts.get(s.id) ?? 0;
      const pct = mappedKeys.length > 0 ? (count / mappedKeys.length) * 100 : 0;
      return { server: s, count, pct };
    });
  }, [mappedKeys, servers]);

  // Colored ownership segments on the ring perimeter
  const ringSegments = useMemo(() => {
    if (vnodes.length === 0) return [];
    return vnodes.map((vn, idx) => {
      const prev = vnodes[(idx - 1 + vnodes.length) % vnodes.length];
      return {
        id: `${prev.id}->${vn.id}`,
        serverId: vn.serverId,
        colorIndex: vn.colorIndex,
        path:
          vnodes.length === 1
            ? ''
            : describeClockwiseArc(CX, CY, RING_R, prev.angle, vn.angle),
      };
    });
  }, [vnodes]);

  const commitTopologyChange = (
    nextServers: ServerNode[],
    nextVnodes: number,
    actionLabel: string
  ) => {
    const prevOwners = ownerMapFromServers(keys, servers, vnodeCount);
    const nextVirtual = buildVirtualNodes(nextServers, nextVnodes);
    const remapped = mapKeys(keys, nextVirtual, prevOwners);
    const moved = new Set<string>();
    for (const mk of remapped) {
      if (mk.moved) moved.add(mk.key);
    }
    setServers(nextServers);
    setVnodeCount(nextVnodes);
    setMovedKeys(moved);
    setStats({
      movedCount: moved.size,
      totalCount: keys.length,
      action: actionLabel,
    });
    if (selectedServerId && !nextServers.some((s) => s.id === selectedServerId)) {
      setSelectedServerId(null);
    }
  };

  const handleAddServer = () => {
    if (servers.length >= MAX_SERVERS) return;
    const usedNums = new Set(servers.map((s) => Number(s.id.slice(1))));
    let num = 1;
    while (usedNums.has(num)) num += 1;
    const nextServer: ServerNode = {
      id: `S${num}`,
      label: `S${num}`,
      colorIndex: (num - 1) % 6,
    };
    const nextServers = [...servers, nextServer];
    commitTopologyChange(
      nextServers,
      vnodeCount,
      isVi ? `Đã thêm ${nextServer.label}` : `Added ${nextServer.label}`
    );
  };

  const handleRemoveServer = () => {
    if (servers.length <= 1) return;
    const removed = servers[servers.length - 1];
    const nextServers = servers.slice(0, -1);
    commitTopologyChange(
      nextServers,
      vnodeCount,
      isVi ? `Đã xóa ${removed.label}` : `Removed ${removed.label}`
    );
  };

  const handleVnodeChange = (nextCount: number) => {
    if (nextCount === vnodeCount) return;
    commitTopologyChange(
      servers,
      nextCount,
      isVi ? `Virtual nodes: ${nextCount}` : `Virtual nodes: ${nextCount}`
    );
  };

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) return;
    if (!keys.includes(cleaned)) {
      setKeys((prev) => [...prev, cleaned]);
    }
    setActiveKey(cleaned);
    setLookupSeq((s) => s + 1);
    setKeyInput('');
  };

  const handleReset = () => {
    setServers(INITIAL_SERVERS);
    setVnodeCount(2);
    setKeys(INITIAL_KEYS);
    setKeyInput('');
    setActiveKey(INITIAL_KEYS[0]);
    setLookupSeq((s) => s + 1);
    setSelectedServerId(null);
    setMovedKeys(new Set());
    setStats({
      movedCount: 0,
      totalCount: INITIAL_KEYS.length,
      action: '',
    });
  };

  const activeMapped = mappedKeys.find((mk) => mk.key === activeKey) ?? null;
  const movedPct = stats.totalCount > 0 ? (stats.movedCount / stats.totalCount) * 100 : 0;

  return (
    <VizFrame
      figNumber="03"
      title={
        isVi
          ? 'Vòng băm nhất quán (Consistent Hash Ring)'
          : 'Consistent Hash Ring'
      }
      subtitle={
        isVi
          ? 'Thêm/xóa máy chủ hoặc chỉnh virtual nodes để xem bao nhiêu khóa thực sự phải di chuyển.'
          : 'Add or remove servers, tune virtual nodes, and watch exactly how many keys get reassigned.'
      }
      caption={
        isVi
          ? 'Mỗi khóa đi theo chiều kim đồng hồ đến nút ảo (virtual node) đầu tiên trên vòng 0–359°. Thay đổi topology chỉ dịch chuyển xấp xỉ K/N khóa thay vì gần như toàn bộ.'
          : 'Each key walks clockwise to the first virtual node on the 0–359° ring. Topology changes reassign roughly K/N keys instead of reshuffling nearly the entire keyspace.'
      }
    >
      {/* Controls */}
      <div className="viz-toolbar">
        <div className="viz-action-group">
          <button
            type="button"
            className="viz-btn viz-btn-primary"
            onClick={handleAddServer}
            disabled={servers.length >= MAX_SERVERS}
          >
            <Plus size={14} aria-hidden="true" />
            <span>{isVi ? 'Thêm Server' : 'Add Server'}</span>
          </button>
          <button
            type="button"
            className="viz-btn"
            onClick={handleRemoveServer}
            disabled={servers.length <= 1}
          >
            <Minus size={14} aria-hidden="true" />
            <span>{isVi ? 'Xóa Server' : 'Remove Server'}</span>
          </button>
          <button type="button" className="viz-btn" onClick={handleReset}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>{isVi ? 'Đặt lại' : 'Reset'}</span>
          </button>
        </div>

        <label className="viz-slider-control ch-vnode-slider">
          <span>
            {isVi ? 'Virtual Nodes' : 'Virtual Nodes'}: <strong>{vnodeCount}</strong>
          </span>
          <input
            type="range"
            min={1}
            max={4}
            value={vnodeCount}
            onChange={(e) => handleVnodeChange(Number(e.target.value))}
            aria-label={isVi ? 'Số nút ảo trên mỗi máy chủ' : 'Virtual nodes per server'}
          />
        </label>
      </div>

      {/* Key lookup form */}
      <form className="ch-lookup-form" onSubmit={handleLookupSubmit}>
        <div className="ch-input-wrap">
          <Search size={14} className="ch-input-icon" aria-hidden="true" />
          <input
            type="text"
            className="ch-input"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder={
              isVi
                ? 'Nhập khóa để thêm / tra cứu (vd: order:512)'
                : 'Add or lookup a key (e.g. order:512)'
            }
            aria-label={isVi ? 'Thêm hoặc tra cứu khóa' : 'Add or lookup key'}
            maxLength={32}
          />
        </div>
        <button type="submit" className="viz-btn viz-btn-primary">
          {isVi ? 'Thêm / Tra cứu' : 'Add / Lookup'}
        </button>
      </form>

      {/* Main split: SVG Ring + Distribution & Reassignment panel */}
      <div className="ch-layout">
        <div className="ch-ring-wrap">
          <svg
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
            className="ch-svg"
            role="img"
            aria-label={isVi ? 'Sơ đồ vòng băm nhất quán' : 'Consistent hash ring diagram'}
          >
            {/* Subtle atlas crosshairs */}
            <circle cx={CX} cy={CY} r={RING_R + 14} className="ch-outer-guide" />
            <circle cx={CX} cy={CY} r={KEY_R} className="ch-inner-guide" />
            <line x1={CX} y1={CY - RING_R - 18} x2={CX} y2={CY + RING_R + 18} className="ch-axis" />
            <line x1={CX - RING_R - 18} y1={CY} x2={CX + RING_R + 18} y2={CY} className="ch-axis" />

            {/* Degree ticks (cardinal labels tucked cleanly inside ring to avoid vnode collisions) */}
            {Array.from({ length: 12 }, (_, i) => {
              const deg = i * 30;
              const p1 = polarToCartesian(CX, CY, RING_R + 11, deg);
              const p2 = polarToCartesian(CX, CY, RING_R + 17, deg);
              const lbl = polarToCartesian(CX, CY, DEG_LBL_R, deg);
              return (
                <g key={deg}>
                  <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="ch-tick" />
                  {deg % 90 === 0 ? (
                    <text
                      x={lbl.x}
                      y={lbl.y}
                      className="ch-deg-label"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {deg}°
                    </text>
                  ) : null}
                </g>
              );
            })}

            {/* Base ring track */}
            <circle cx={CX} cy={CY} r={RING_R} className="ch-base-ring" />

            {/* Colored ownership arcs */}
            {vnodes.length === 1 ? (
              <circle
                cx={CX}
                cy={CY}
                r={RING_R}
                className="ch-segment"
                style={{
                  stroke: `var(--viz-node-${vnodes[0].colorIndex})`,
                  opacity: selectedServerId && selectedServerId !== vnodes[0].serverId ? 0.22 : 0.82,
                }}
              />
            ) : (
              ringSegments.map((seg) => (
                <path
                  key={seg.id}
                  d={seg.path}
                  className="ch-segment"
                  style={{
                    stroke: `var(--viz-node-${seg.colorIndex})`,
                    opacity: selectedServerId && selectedServerId !== seg.serverId ? 0.16 : 0.82,
                  }}
                />
              ))
            )}

            {/* Active lookup clockwise arc */}
            {activeMapped ? (
              <g key={`lookup-${lookupSeq}-${activeMapped.owner.id}`}>
                <path
                  d={describeClockwiseArc(
                    CX,
                    CY,
                    LOOKUP_R,
                    activeMapped.angle,
                    activeMapped.owner.angle
                  )}
                  className="ch-lookup-arc"
                  style={{ stroke: `var(--viz-node-${activeMapped.owner.colorIndex})` }}
                />
                {(() => {
                  const kp = polarToCartesian(CX, CY, KEY_R, activeMapped.angle);
                  const rp = polarToCartesian(CX, CY, LOOKUP_R, activeMapped.angle);
                  const vp = polarToCartesian(CX, CY, RING_R, activeMapped.owner.angle);
                  const vrp = polarToCartesian(CX, CY, LOOKUP_R, activeMapped.owner.angle);
                  return (
                    <>
                      <line x1={kp.x} y1={kp.y} x2={rp.x} y2={rp.y} className="ch-lookup-ray" />
                      <line x1={vrp.x} y1={vrp.y} x2={vp.x} y2={vp.y} className="ch-lookup-ray" />
                    </>
                  );
                })()}
              </g>
            ) : null}

            {/* Key dots */}
            {mappedKeys.map((mk) => {
              const pos = polarToCartesian(CX, CY, KEY_R, mk.angle);
              const isActive = mk.key === activeKey;
              const isDimmed = selectedServerId !== null && selectedServerId !== mk.owner.serverId;
              return (
                <g
                  key={mk.key}
                  className={`ch-key-node${isActive ? ' is-active' : ''}${mk.moved ? ' is-moved' : ''}`}
                  style={{ opacity: isDimmed && !isActive ? 0.25 : 1 }}
                  onClick={() => {
                    setActiveKey(mk.key);
                    setLookupSeq((s) => s + 1);
                  }}
                >
                  <title>
                    {mk.key} ({mk.angle}°) → {mk.owner.id}
                  </title>
                  {mk.moved ? (
                    <circle cx={pos.x} cy={pos.y} r={9} className="ch-key-moved-ring" />
                  ) : null}
                  {isActive ? (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={10}
                      className="ch-key-active-ring"
                      style={{ stroke: `var(--viz-node-${mk.owner.colorIndex})` }}
                    />
                  ) : null}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isActive ? 5.8 : 4.4}
                    style={{ fill: `var(--viz-node-${mk.owner.colorIndex})` }}
                    className="ch-key-dot"
                  />
                </g>
              );
            })}

            {/* Virtual server nodes */}
            {vnodes.map((vn) => {
              const pos = polarToCartesian(CX, CY, RING_R, vn.angle);
              const leaderStart = polarToCartesian(CX, CY, RING_R + 8, vn.angle);
              const placement = labelPositions.get(vn.id) ?? {
                ...polarToCartesian(CX, CY, VNODE_LBL_R, vn.angle),
                nudged: false,
              };
              const isActiveOwner = activeMapped?.owner.id === vn.id;
              const isDimmed = selectedServerId !== null && selectedServerId !== vn.serverId;
              return (
                <g
                  key={vn.id}
                  className={`ch-vnode${isActiveOwner ? ' is-active' : ''}`}
                  style={{ opacity: isDimmed ? 0.28 : 1 }}
                  onClick={() =>
                    setSelectedServerId((prev) => (prev === vn.serverId ? null : vn.serverId))
                  }
                >
                  <title>
                    {vn.id} · {vn.angle}°
                  </title>
                  <line
                    x1={leaderStart.x}
                    y1={leaderStart.y}
                    x2={placement.x}
                    y2={placement.y}
                    className={`ch-vnode-leader${placement.nudged ? ' is-nudged' : ''}`}
                  />
                  {isActiveOwner ? (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={13}
                      className="ch-vnode-halo"
                      style={{ stroke: `var(--viz-node-${vn.colorIndex})` }}
                    />
                  ) : null}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isActiveOwner ? 8.5 : 7}
                    style={{ fill: `var(--viz-node-${vn.colorIndex})` }}
                    className="ch-vnode-dot"
                  />
                  <text
                    x={placement.x}
                    y={placement.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="ch-vnode-label"
                  >
                    {vn.id}
                  </text>
                </g>
              );
            })}

            {/* Center readout */}
            <circle cx={CX} cy={CY} r={66} className="ch-center-disc" />
            <text x={CX} y={CY - 16} textAnchor="middle" className="ch-center-kicker">
              {servers.length} {isVi ? 'server' : 'srv'} · {vnodes.length} vnodes
            </text>
            {activeMapped ? (
              <>
                <text x={CX} y={CY + 4} textAnchor="middle" className="ch-center-key">
                  {activeMapped.key.length > 14
                    ? `${activeMapped.key.slice(0, 13)}…`
                    : activeMapped.key}
                </text>
                <text
                  x={CX}
                  y={CY + 24}
                  textAnchor="middle"
                  className="ch-center-owner"
                  style={{ fill: `var(--viz-node-${activeMapped.owner.colorIndex})` }}
                >
                  {activeMapped.angle}° → {activeMapped.owner.id}
                </text>
              </>
            ) : (
              <text x={CX} y={CY + 10} textAnchor="middle" className="ch-center-key">
                {keys.length} {isVi ? 'khóa' : 'keys'}
              </text>
            )}
          </svg>
        </div>

        {/* Distribution + Reassignment side panel */}
        <div className="ch-side">
          <div className="ch-stat-card">
            <div className="ch-stat-label">
              {isVi ? 'Khóa phải di chuyển (lần thay đổi gần nhất)' : 'Keys reassigned (last change)'}
            </div>
            <div className="ch-stat-value-row">
              <span className="ch-stat-value">
                {stats.movedCount} / {stats.totalCount}
              </span>
              <span className="ch-stat-pct">{movedPct.toFixed(1)}%</span>
            </div>
            <div className="ch-stat-note">
              {stats.action
                ? stats.action
                : isVi
                  ? 'Hãy thêm/xóa server hoặc chỉnh vnodes để đo mức độ tái phân bổ.'
                  : 'Add/remove a server or change vnodes to measure churn.'}
            </div>
          </div>

          <div className="ch-dist-panel">
            <div className="ch-dist-title">
              <span>{isVi ? 'Phân bổ khóa theo máy chủ' : 'Key distribution per server'}</span>
              {selectedServerId ? (
                <button
                  type="button"
                  className="ch-clear-filter"
                  onClick={() => setSelectedServerId(null)}
                >
                  {isVi ? 'Hiện tất cả' : 'Show all'}
                </button>
              ) : null}
            </div>
            <div className="ch-dist-list">
              {distribution.map(({ server, count, pct }) => {
                const isSelected = selectedServerId === server.id;
                return (
                  <button
                    key={server.id}
                    type="button"
                    className={`ch-dist-row${isSelected ? ' is-selected' : ''}`}
                    onClick={() =>
                      setSelectedServerId((prev) => (prev === server.id ? null : server.id))
                    }
                  >
                    <div className="ch-dist-row-head">
                      <span className="ch-dist-name">
                        <span
                          className="ch-node-swatch"
                          style={{ backgroundColor: `var(--viz-node-${server.colorIndex})` }}
                        />
                        {server.label}
                      </span>
                      <span className="ch-dist-count">
                        {count} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="ch-dist-track">
                      <div
                        className="ch-dist-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: `var(--viz-node-${server.colorIndex})`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clickable keys chip list */}
          <div className="ch-keys-panel">
            <div className="ch-dist-title">
              <span>
                {isVi ? `Khóa hiện có (${keys.length})` : `Active keys (${keys.length})`}
              </span>
            </div>
            <div className="ch-key-chips">
              {mappedKeys.map((mk) => (
                <button
                  key={mk.key}
                  type="button"
                  className={`ch-key-chip${mk.key === activeKey ? ' is-active' : ''}${
                    mk.moved ? ' is-moved' : ''
                  }`}
                  onClick={() => {
                    setActiveKey(mk.key);
                    setLookupSeq((s) => s + 1);
                  }}
                >
                  <span
                    className="ch-key-chip-dot"
                    style={{ backgroundColor: `var(--viz-node-${mk.owner.colorIndex})` }}
                  />
                  <span>{mk.key}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </VizFrame>
  );
}
