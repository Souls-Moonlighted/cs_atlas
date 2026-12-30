import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';
import { VizFrame } from './VizFrame';
import './TwosComplementLab.css';

interface LastOpState {
  label: string;
  carryFlag: boolean;
  overflowFlag: boolean;
}

interface PresetItem {
  value: number;
  label: string;
}

const INITIAL_BYTE = 0b11111111;
const BIT_INDICES = [7, 6, 5, 4, 3, 2, 1, 0] as const;

const PRESETS: PresetItem[] = [
  { value: 0x00, label: '0' },
  { value: 0x01, label: '+1' },
  { value: 0xff, label: '-1 (0xFF)' },
  { value: 0x7f, label: '+127 (INT8_MAX)' },
  { value: 0x80, label: '-128 (INT8_MIN)' },
];

const CX = 130;
const CY = 130;
const OUTER_R = 92;
const INNER_R = 66;
const LABEL_OUTER_R = 112;
const LABEL_INNER_R = 54;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function polarToCartesian(radius: number, angleRad: number): { x: number; y: number } {
  return {
    x: round2(CX + radius * Math.cos(angleRad)),
    y: round2(CY + radius * Math.sin(angleRad)),
  };
}

function byteToAngleRad(value: number): number {
  return (value / 256) * Math.PI * 2 - Math.PI / 2;
}

function buildArcPath(radius: number, startVal: number, endVal: number): string {
  const start = polarToCartesian(radius, byteToAngleRad(startVal));
  const end = polarToCartesian(radius, byteToAngleRad(endVal));
  const span = endVal - startVal;
  const largeArc = span > 128 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function toBinary8(byte: number): string {
  return (byte & 0xff).toString(2).padStart(8, '0');
}

function toHex2(byte: number): string {
  return `0x${(byte & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
}

function decodeTwos(byte: number): number {
  return byte & 0x80 ? byte - 256 : byte;
}

function decodeSignMagnitude(byte: number): string {
  const mag = byte & 0x7f;
  if (mag === 0) {
    return byte & 0x80 ? '-0' : '+0';
  }
  return byte & 0x80 ? `-${mag}` : `${mag}`;
}

function decodeOnesComplement(byte: number): string {
  if (byte === 0xff) return '-0';
  if (byte === 0x00) return '+0';
  return byte & 0x80 ? `-${(~byte) & 0xff}` : `${byte}`;
}

function formatSigned(val: number): string {
  if (val > 0) return `+${val}`;
  return `${val}`;
}

const POSITIVE_HALF_ARC = buildArcPath(OUTER_R, 0, 128);
const NEGATIVE_HALF_ARC = buildArcPath(OUTER_R, 128, 256);

const WHEEL_TICKS = [
  { val: 0, unsignedLabel: '0', signedLabel: '0', showOuter: false, showInner: false },
  { val: 64, unsignedLabel: '64', signedLabel: '+64', showOuter: true, showInner: true },
  { val: 128, unsignedLabel: '128', signedLabel: '-128', showOuter: false, showInner: false },
  { val: 192, unsignedLabel: '192', signedLabel: '-64', showOuter: true, showInner: true },
] as const;

export function TwosComplementLab() {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  const [byte, setByte] = useState<number>(INITIAL_BYTE);
  const [lastOp, setLastOp] = useState<LastOpState | null>(null);

  const twosVal = decodeTwos(byte);
  const unsignedVal = byte & 0xff;
  const signMagVal = decodeSignMagnitude(byte);
  const onesVal = decodeOnesComplement(byte);
  const binStr = toBinary8(byte);
  const hexStr = toHex2(byte);
  const isNegative = (byte & 0x80) !== 0;

  const activeTerms = BIT_INDICES.filter((bit) => ((byte >> bit) & 1) === 1).map((bit) =>
    bit === 7 ? -128 : 1 << bit
  );

  const handleToggleBit = (bit: number) => {
    setByte((prev) => (prev ^ (1 << bit)) & 0xff);
    setLastOp({
      label: isVi ? `Đảo bit b${bit}` : `Toggle b${bit}`,
      carryFlag: false,
      overflowFlag: false,
    });
  };

  const handleDecrement = () => {
    const next = (byte - 1) & 0xff;
    const carryFlag = byte === 0x00;
    const overflowFlag = byte === 0x80;
    setByte(next);
    setLastOp({
      label: `${toHex2(byte)} - 1 → ${toHex2(next)}`,
      carryFlag,
      overflowFlag,
    });
  };

  const handleIncrement = () => {
    const next = (byte + 1) & 0xff;
    const carryFlag = byte === 0xff;
    const overflowFlag = byte === 0x7f;
    setByte(next);
    setLastOp({
      label: `${toHex2(byte)} + 1 → ${toHex2(next)}`,
      carryFlag,
      overflowFlag,
    });
  };

  const handleInvert = () => {
    const next = (~byte) & 0xff;
    setByte(next);
    setLastOp({
      label: `~${toHex2(byte)} → ${toHex2(next)}`,
      carryFlag: false,
      overflowFlag: false,
    });
  };

  const handleNegate = () => {
    const next = ((~byte) + 1) & 0xff;
    const overflowFlag = byte === 0x80;
    const carryFlag = byte !== 0x00;
    setByte(next);
    setLastOp({
      label: `-${toHex2(byte)} → ${toHex2(next)}`,
      carryFlag,
      overflowFlag,
    });
  };

  const handlePreset = (preset: PresetItem) => {
    setByte(preset.value & 0xff);
    setLastOp({
      label: isVi ? `Nạp mẫu ${preset.label}` : `Load preset ${preset.label}`,
      carryFlag: false,
      overflowFlag: false,
    });
  };

  const handleReset = () => {
    setByte(INITIAL_BYTE);
    setLastOp(null);
  };

  const pointerAngle = byteToAngleRad(byte);
  const pointerOuter = polarToCartesian(OUTER_R, pointerAngle);
  const pointerInner = polarToCartesian(39, pointerAngle);

  const topSeamIn = polarToCartesian(OUTER_R - 10, byteToAngleRad(0));
  const topSeamOut = polarToCartesian(OUTER_R + 10, byteToAngleRad(0));
  const botSeamIn = polarToCartesian(OUTER_R - 10, byteToAngleRad(128));
  const botSeamOut = polarToCartesian(OUTER_R + 10, byteToAngleRad(128));

  return (
    <VizFrame
      figNumber="01"
      title={
        isVi
          ? "Phòng thí nghiệm Two's Complement & vòng số modulo 8-bit"
          : "Two's Complement & 8-Bit Modular Arithmetic Lab"
      }
      subtitle={
        isVi
          ? 'Bật/tắt từng bit trong thanh ghi 8-bit để quan sát cùng một chuỗi bit dưới 4 hệ mã hóa và hai biên tràn trên vòng số.'
          : 'Toggle individual bits in an 8-bit register to inspect the same bit pattern across four encodings and both wrap-around seams.'
      }
      legend={
        <div className="viz-legend-items">
          <span className="viz-legend-item">
            <span className="viz-swatch tc-sw-sign" />
            {isVi ? 'Bit dấu b7 (trọng số -128)' : 'Sign bit b7 (weight -128)'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch tc-sw-mag" />
            {isVi ? 'Bit độ lớn đang bật (= 1)' : 'Active magnitude bit (= 1)'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch tc-sw-of" />
            {isVi ? 'Tràn có dấu OF (+127 | -128)' : 'Signed overflow OF (+127 | -128)'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch tc-sw-cf" />
            {isVi ? 'Nhớ/mượn không dấu CF (255 | 0)' : 'Unsigned carry/borrow CF (255 | 0)'}
          </span>
        </div>
      }
      caption={
        isVi
          ? 'ALU cộng cùng một chuỗi 8 bit mà không phân biệt có dấu hay không dấu. Biên tràn không dấu (CF) nằm ở đỉnh 255 | 0, còn biên tràn có dấu (OF) nằm ở đáy +127 | -128.'
          : 'The ALU adds the exact same 8-bit pattern regardless of signedness. The unsigned wrap seam (CF) sits at 255 | 0, while the signed overflow seam (OF) sits at +127 | -128.'
      }
    >
      <div className="tc-root">
        {/* 8-bit clickable register */}
        <div className="tc-register-section">
          <div className="tc-section-head">
            <span className="tc-section-title">
              {isVi ? 'Thanh ghi 8-bit (nhấn để đảo bit)' : '8-bit Register (click to toggle bits)'}
            </span>
            <span className="tc-hex-chip">
              0b{binStr} · {hexStr}
            </span>
          </div>

          <div
            className="tc-bit-grid"
            role="group"
            aria-label={isVi ? 'Các bit trong thanh ghi 8-bit' : '8-bit register bits'}
          >
            {BIT_INDICES.map((bit) => {
              const isOn = ((byte >> bit) & 1) === 1;
              const isSign = bit === 7;
              const weightLabel = isSign ? '-128' : `+${1 << bit}`;
              const classes = ['tc-bit-btn', isSign ? 'is-sign' : 'is-mag'];
              if (isOn) classes.push('is-on');

              return (
                <button
                  key={bit}
                  type="button"
                  className={classes.join(' ')}
                  aria-pressed={isOn}
                  aria-label={
                    isVi
                      ? `Bit b${bit}, trọng số ${weightLabel}, giá trị ${isOn ? 1 : 0}`
                      : `Bit b${bit}, weight ${weightLabel}, value ${isOn ? 1 : 0}`
                  }
                  onClick={() => handleToggleBit(bit)}
                >
                  <span className="tc-bit-idx">b{bit}</span>
                  <span className="tc-bit-val">{isOn ? '1' : '0'}</span>
                  <span className="tc-bit-weight">{weightLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="tc-formula" aria-live="polite">
            <span className="tc-formula-bin">{binStr}</span>
            <span className="tc-formula-eq">=</span>
            {activeTerms.length === 0 ? (
              <span className="tc-formula-res">0</span>
            ) : (
              <>
                {activeTerms.map((term, idx) => {
                  const isNegTerm = term < 0;
                  return (
                    <span key={term} className={isNegTerm ? 'tc-formula-neg' : 'tc-formula-pos'}>
                      {idx > 0 ? `+ ${term}` : `${term}`}
                    </span>
                  );
                })}
                <span className="tc-formula-eq">=</span>
                <span className="tc-formula-res">{formatSigned(twosVal)}</span>
              </>
            )}
          </div>
        </div>

        {/* 4-Way Live Interpretation Telemetry Strip */}
        <div className="tc-telemetry">
          <div className="tc-decode-card is-primary">
            <span className="tc-decode-label">
              {isVi ? "Two's complement (int8_t)" : "Two's complement (int8_t)"}
            </span>
            <span className="tc-decode-value">{formatSigned(twosVal)}</span>
            <span className="tc-decode-meta">[-128, +127]</span>
          </div>

          <div className="tc-decode-card">
            <span className="tc-decode-label">
              {isVi ? 'Không dấu (uint8_t)' : 'Unsigned (uint8_t)'}
            </span>
            <span className="tc-decode-value">{unsignedVal}</span>
            <span className="tc-decode-meta">[0, 255]</span>
          </div>

          <div className="tc-decode-card">
            <span className="tc-decode-label">
              {isVi ? 'Sign-magnitude' : 'Sign-magnitude'}
            </span>
            <span className="tc-decode-value">{signMagVal}</span>
            <span className="tc-decode-meta">{isVi ? 'hai số 0' : 'two zeros'}</span>
          </div>

          <div className="tc-decode-card">
            <span className="tc-decode-label">
              {isVi ? "Ones' complement" : "Ones' complement"}
            </span>
            <span className="tc-decode-value">{onesVal}</span>
            <span className="tc-decode-meta">{isVi ? 'hai số 0' : 'two zeros'}</span>
          </div>
        </div>

        {/* Main Split: ALU Controls + Modular Number Wheel */}
        <div className="tc-split">
          <div className="tc-controls-panel">
            <div className="tc-control-group">
              <span className="tc-group-label">
                {isVi ? 'Phép toán ALU 8-bit' : '8-bit ALU Operations'}
              </span>
              <div className="tc-btn-row">
                <button type="button" className="tc-alu-btn" onClick={handleDecrement}>
                  -1
                </button>
                <button
                  type="button"
                  className="tc-alu-btn"
                  onClick={handleIncrement}
                >
                  +1
                </button>
                <button
                  type="button"
                  className="tc-alu-btn"
                  onClick={handleInvert}
                  title={isVi ? "Đảo từng bit (ones' complement)" : "Bitwise NOT (ones' complement)"}
                >
                  ~x
                </button>
                <button
                  type="button"
                  className="tc-alu-btn"
                  onClick={handleNegate}
                  title={isVi ? "Đổi dấu two's complement (~x + 1)" : "Two's complement negate (~x + 1)"}
                >
                  -x
                </button>
                <button type="button" className="tc-alu-btn is-reset" onClick={handleReset}>
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>{isVi ? 'Đặt lại' : 'Reset'}</span>
                </button>
              </div>
            </div>

            <div className="tc-control-group">
              <span className="tc-group-label">
                {isVi ? 'Giá trị mẫu nhanh' : 'Quick Presets'}
              </span>
              <div className="tc-btn-row">
                {PRESETS.map((preset) => {
                  const isActive = byte === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      className={`tc-preset-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => handlePreset(preset)}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="tc-flags-box" aria-live="polite">
              <div className="tc-flags-row">
                <span className={`tc-flag-pill${lastOp?.overflowFlag ? ' is-of' : ''}`}>
                  OF = {lastOp?.overflowFlag ? '1' : '0'}
                </span>
                <span className={`tc-flag-pill${lastOp?.carryFlag ? ' is-cf' : ''}`}>
                  CF = {lastOp?.carryFlag ? '1' : '0'}
                </span>
                {lastOp && !lastOp.overflowFlag && !lastOp.carryFlag ? (
                  <span className="tc-flag-pill is-ok">
                    {isVi ? 'Trong biên' : 'In range'}
                  </span>
                ) : null}
              </div>

              <p className="tc-op-note">
                {lastOp ? (
                  <>
                    <strong>{isVi ? 'Thao tác gần nhất:' : 'Last op:'}</strong>{' '}
                    <code>{lastOp.label}</code>
                    {lastOp.overflowFlag
                      ? isVi
                        ? ' — Xảy ra tràn có dấu (Signed Overflow): kết quả vượt qua biên +127 | -128 của int8_t.'
                        : ' — Signed Overflow triggered: the result crossed the +127 | -128 boundary of int8_t.'
                      : null}
                    {lastOp.carryFlag
                      ? isVi
                        ? ' — Kích hoạt cờ nhớ/mượn (Unsigned Carry/Borrow): giá trị quấn qua biên 255 | 0 hoặc phép đảo dấu khác 0.'
                        : ' — Unsigned Carry/Borrow triggered: value wrapped across 255 | 0 or negated a non-zero operand.'
                      : null}
                    {!lastOp.overflowFlag && !lastOp.carryFlag
                      ? isVi
                        ? ' — Không vượt biên có dấu hay không dấu.'
                        : ' — Neither signed nor unsigned boundary was crossed.'
                      : null}
                  </>
                ) : isVi ? (
                  'Khởi tạo ở 0xFF (11111111). Thử nhấn +1 để quan sát cờ CF = 1 (255 → 0), hoặc nạp +127 rồi nhấn +1 để quan sát cờ OF = 1 (+127 → -128).'
                ) : (
                  'Initialized to 0xFF (11111111). Press +1 to observe CF = 1 (255 → 0), or load +127 and press +1 to observe OF = 1 (+127 → -128).'
                )}
              </p>
            </div>
          </div>

          <div className="tc-wheel-panel">
            <span className="tc-group-label">
              {isVi ? 'Vòng số modulo 2^8' : 'Modulo 2^8 Number Wheel'}
            </span>
            <svg
              className="tc-wheel-svg"
              viewBox="0 0 260 260"
              role="img"
              aria-label={
                isVi
                  ? `Vòng số 8-bit đang trỏ tới ${unsignedVal} không dấu và ${twosVal} có dấu`
                  : `8-bit modular number wheel pointing to ${unsignedVal} unsigned and ${twosVal} signed`
              }
            >
              {/* Outer background track & signed-half tints */}
              <circle className="tc-wheel-outer-ring" cx={CX} cy={CY} r={OUTER_R} />
              <path className="tc-wheel-pos-arc" d={POSITIVE_HALF_ARC} />
              <path className="tc-wheel-neg-arc" d={NEGATIVE_HALF_ARC} />
              <circle className="tc-wheel-inner-ring" cx={CX} cy={CY} r={INNER_R} />

              {/* Quarter ticks and labels */}
              {WHEEL_TICKS.map((tick) => {
                const rad = byteToAngleRad(tick.val);
                const tIn = polarToCartesian(OUTER_R - 7, rad);
                const tOut = polarToCartesian(OUTER_R + 7, rad);
                const outerLbl = polarToCartesian(LABEL_OUTER_R, rad);
                const innerLbl = polarToCartesian(LABEL_INNER_R, rad);
                return (
                  <g key={tick.val}>
                    <line
                      className="tc-wheel-tick"
                      x1={tIn.x}
                      y1={tIn.y}
                      x2={tOut.x}
                      y2={tOut.y}
                    />
                    {tick.showOuter ? (
                      <text
                        className="tc-wheel-label-outer"
                        x={outerLbl.x}
                        y={outerLbl.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {tick.unsignedLabel}
                      </text>
                    ) : null}
                    {tick.showInner ? (
                      <text
                        className="tc-wheel-label-inner"
                        x={innerLbl.x}
                        y={innerLbl.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {tick.signedLabel}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {/* Unsigned wrap seam at 12 o'clock (255 | 0) */}
              <line
                className="tc-wheel-seam-unsigned"
                x1={topSeamIn.x}
                y1={topSeamIn.y}
                x2={topSeamOut.x}
                y2={topSeamOut.y}
              />
              <text
                className="tc-wheel-label-seam-u"
                x={CX}
                y={15}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                255 | 0 (CF)
              </text>
              <text
                className="tc-wheel-label-inner"
                x={CX}
                y={76}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                0
              </text>

              {/* Signed overflow seam at 6 o'clock (+127 | -128) */}
              <line
                className="tc-wheel-seam-signed"
                x1={botSeamIn.x}
                y1={botSeamIn.y}
                x2={botSeamOut.x}
                y2={botSeamOut.y}
              />
              <text
                className="tc-wheel-label-seam-s"
                x={CX}
                y={184}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                +127 | -128
              </text>
              <text
                className="tc-wheel-label-seam-s"
                x={CX}
                y={245}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                127 | 128 (OF)
              </text>

              {/* Active byte pointer */}
              <line
                className={`tc-wheel-hand ${isNegative ? 'is-negative' : 'is-nonneg'}`}
                x1={pointerInner.x}
                y1={pointerInner.y}
                x2={pointerOuter.x}
                y2={pointerOuter.y}
              />
              <circle
                className={`tc-wheel-marker ${isNegative ? 'is-negative' : 'is-nonneg'}`}
                cx={pointerOuter.x}
                cy={pointerOuter.y}
                r={6.5}
              />

              {/* Center readout */}
              <circle className="tc-wheel-center" cx={CX} cy={CY} r={38} />
              <text
                className="tc-wheel-center-main"
                x={CX}
                y={CY - 4}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {formatSigned(twosVal)}
              </text>
              <text
                className="tc-wheel-center-sub"
                x={CX}
                y={CY + 14}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                u={unsignedVal}
              </text>
            </svg>
          </div>
        </div>
      </div>
    </VizFrame>
  );
}
