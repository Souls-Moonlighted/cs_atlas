import { useMemo, useState, type FormEvent } from 'react';
import { useLocale } from '../../i18n/LocaleContext';
import { VizFrame } from './VizFrame';
import './FloatFormatsComparator.css';

type FormatId = 'fp64' | 'fp32' | 'bf16' | 'fp16' | 'e5m2' | 'e4m3';

type QuantStatus =
  | 'exact'
  | 'normal'
  | 'subnormal'
  | 'underflow'
  | 'overflow-inf'
  | 'overflow-e4m3'
  | 'zero'
  | 'inf'
  | 'nan';

interface FloatFormatSpec {
  id: FormatId;
  label: string;
  subLabel: string;
  expBits: number;
  fracBits: number;
  totalBits: number;
  bias: number;
  minNormalExp: number;
  maxExp: number;
  hasInf: boolean;
  maxFinite: number;
  minNormal: number;
  minSubnormal: number;
  maxFiniteText: string;
  plotInRangeChart: boolean;
}

const FORMATS: ReadonlyArray<FloatFormatSpec> = [
  {
    id: 'fp64',
    label: 'FP64',
    subLabel: 'binary64',
    expBits: 11,
    fracBits: 52,
    totalBits: 64,
    bias: 1023,
    minNormalExp: -1022,
    maxExp: 1023,
    hasInf: true,
    maxFinite: 1.7976931348623157e308,
    minNormal: 2.2250738585072014e-308,
    minSubnormal: 4.9406564584124654e-324,
    maxFiniteText: '1.80e308',
    plotInRangeChart: false,
  },
  {
    id: 'fp32',
    label: 'FP32',
    subLabel: 'binary32',
    expBits: 8,
    fracBits: 23,
    totalBits: 32,
    bias: 127,
    minNormalExp: -126,
    maxExp: 127,
    hasInf: true,
    maxFinite: 3.4028234663852886e38,
    minNormal: 2 ** -126,
    minSubnormal: 2 ** -149,
    maxFiniteText: '3.40e38',
    plotInRangeChart: true,
  },
  {
    id: 'bf16',
    label: 'BF16',
    subLabel: 'bfloat16',
    expBits: 8,
    fracBits: 7,
    totalBits: 16,
    bias: 127,
    minNormalExp: -126,
    maxExp: 127,
    hasInf: true,
    maxFinite: 3.3895313892515355e38,
    minNormal: 2 ** -126,
    minSubnormal: 2 ** -133,
    maxFiniteText: '3.39e38',
    plotInRangeChart: true,
  },
  {
    id: 'fp16',
    label: 'FP16',
    subLabel: 'binary16',
    expBits: 5,
    fracBits: 10,
    totalBits: 16,
    bias: 15,
    minNormalExp: -14,
    maxExp: 15,
    hasInf: true,
    maxFinite: 65504,
    minNormal: 2 ** -14,
    minSubnormal: 2 ** -24,
    maxFiniteText: '65,504',
    plotInRangeChart: true,
  },
  {
    id: 'e5m2',
    label: 'FP8 (E5M2)',
    subLabel: 'E5M2',
    expBits: 5,
    fracBits: 2,
    totalBits: 8,
    bias: 15,
    minNormalExp: -14,
    maxExp: 15,
    hasInf: true,
    maxFinite: 57344,
    minNormal: 2 ** -14,
    minSubnormal: 2 ** -16,
    maxFiniteText: '57,344',
    plotInRangeChart: true,
  },
  {
    id: 'e4m3',
    label: 'FP8 (E4M3)',
    subLabel: 'E4M3FN',
    expBits: 4,
    fracBits: 3,
    totalBits: 8,
    bias: 7,
    minNormalExp: -6,
    maxExp: 8,
    hasInf: false,
    maxFinite: 448,
    minNormal: 2 ** -6,
    minSubnormal: 2 ** -9,
    maxFiniteText: '448',
    plotInRangeChart: true,
  },
];

interface PresetOption {
  valueText: string;
  numericValue: number;
  labelEn: string;
  labelVi: string;
}

const PRESETS: ReadonlyArray<PresetOption> = [
  {
    valueText: '3.14159265',
    numericValue: 3.14159265,
    labelEn: '3.14159265',
    labelVi: '3.14159265',
  },
  {
    valueText: '0.1',
    numericValue: 0.1,
    labelEn: '0.1',
    labelVi: '0.1',
  },
  {
    valueText: '448',
    numericValue: 448,
    labelEn: '448 (E4M3 max)',
    labelVi: '448 (E4M3 max)',
  },
  {
    valueText: '65504',
    numericValue: 65504,
    labelEn: '65504 (FP16 max)',
    labelVi: '65504 (FP16 max)',
  },
  {
    valueText: '100000',
    numericValue: 100000,
    labelEn: '100000 (FP16 overflow)',
    labelVi: '100000 (FP16 tràn trên)',
  },
  {
    valueText: '1e-5',
    numericValue: 1e-5,
    labelEn: '1e-5 (subnormal / underflow)',
    labelVi: '1e-5 (subnormal / tràn dưới)',
  },
];

interface QuantizedResult {
  spec: FloatFormatSpec;
  value: number;
  status: QuantStatus;
  relErrorPct: number | null;
  valueText: string;
  relErrorText: string;
}

const F64_BUFFER = new ArrayBuffer(8);
const F64_VIEW = new DataView(F64_BUFFER);

function bigIntBitLength(value: bigint): number {
  if (value === 0n) return 0;
  return value.toString(2).length;
}

function decomposeDouble(x: number): {
  negative: boolean;
  sig: bigint;
  lsbExp: number;
  isSubnormal: boolean;
} {
  F64_VIEW.setFloat64(0, x, false);
  const bits = F64_VIEW.getBigUint64(0, false);
  const negative = (bits >> 63n) === 1n;
  const rawExp = Number((bits >> 52n) & 0x7ffn);
  const rawFrac = bits & ((1n << 52n) - 1n);

  if (rawExp === 0) {
    return {
      negative,
      sig: rawFrac,
      lsbExp: -1074,
      isSubnormal: true,
    };
  }

  return {
    negative,
    sig: (1n << 52n) | rawFrac,
    lsbExp: rawExp - 1023 - 52,
    isSubnormal: false,
  };
}

function reconstructNumber(negative: boolean, sig: bigint, lsbExp: number): number {
  const mag = Number(sig) * Math.pow(2, lsbExp);
  return negative ? -mag : mag;
}

function formatFloatValue(value: number, spec: FloatFormatSpec, status: QuantStatus): string {
  if (status === 'nan') return 'NaN';
  if (status === 'overflow-inf' || status === 'inf') {
    return Object.is(value, -Infinity) || value < 0 ? '-Inf' : '+Inf';
  }
  if (status === 'overflow-e4m3') {
    return 'NaN';
  }
  if (status === 'underflow' || value === 0) {
    return Object.is(value, -0) ? '-0' : '0';
  }

  const abs = Math.abs(value);
  if (spec.id === 'fp64') {
    if (abs >= 1e-4 && abs < 1e12) return String(value);
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }

  if (abs < 1e-4 || abs >= 1e7) {
    const expDigits = spec.id === 'fp32' ? 7 : 4;
    return value.toExponential(expDigits).replace(/\.?0+e/, 'e');
  }

  const sigDigits = spec.id === 'fp32' ? 9 : 7;
  const rounded = Number(value.toPrecision(sigDigits));
  return String(rounded);
}

function formatRelativeError(
  input: number,
  quantized: number,
  status: QuantStatus,
): { pct: number | null; text: string } {
  if (status === 'nan' || status === 'inf') {
    return { pct: null, text: '—' };
  }
  if (status === 'overflow-inf' || status === 'overflow-e4m3') {
    return { pct: Infinity, text: '∞' };
  }
  if (status === 'zero' || status === 'exact') {
    return { pct: 0, text: '0%' };
  }
  if (input === 0) {
    return { pct: 0, text: '0%' };
  }
  if (status === 'underflow') {
    return { pct: 100, text: '100%' };
  }

  const pct = (Math.abs(quantized - input) / Math.abs(input)) * 100;
  if (pct === 0) return { pct: 0, text: '0%' };
  if (pct < 0.0001) return { pct, text: `${pct.toExponential(2)}%` };
  if (pct < 1) return { pct, text: `${pct.toFixed(4).replace(/\.?0+$/, '')}%` };
  return { pct, text: `${pct.toFixed(2)}%` };
}

function quantizeToFormat(input: number, spec: FloatFormatSpec): QuantizedResult {
  if (Number.isNaN(input)) {
    return {
      spec,
      value: NaN,
      status: 'nan',
      relErrorPct: null,
      valueText: 'NaN',
      relErrorText: '—',
    };
  }

  if (!Number.isFinite(input)) {
    const status: QuantStatus = spec.hasInf ? 'inf' : 'overflow-e4m3';
    const err = formatRelativeError(input, input, status);
    return {
      spec,
      value: input,
      status,
      relErrorPct: err.pct,
      valueText: formatFloatValue(input, spec, status),
      relErrorText: err.text,
    };
  }

  if (input === 0) {
    return {
      spec,
      value: input,
      status: 'zero',
      relErrorPct: 0,
      valueText: Object.is(input, -0) ? '-0' : '0',
      relErrorText: '0%',
    };
  }

  const { negative, sig, lsbExp, isSubnormal: f64Subnormal } = decomposeDouble(input);

  if (spec.id === 'fp64') {
    const status: QuantStatus = f64Subnormal ? 'subnormal' : 'exact';
    const err = formatRelativeError(input, input, status);
    return {
      spec,
      value: input,
      status,
      relErrorPct: err.pct,
      valueText: formatFloatValue(input, spec, status),
      relErrorText: err.text,
    };
  }

  const sigBitLen = bigIntBitLength(sig);
  const unbiasedExp = lsbExp + sigBitLen - 1;

  if (unbiasedExp > spec.maxExp) {
    const status: QuantStatus = spec.hasInf ? 'overflow-inf' : 'overflow-e4m3';
    const outValue = negative ? -Infinity : Infinity;
    const err = formatRelativeError(input, outValue, status);
    return {
      spec,
      value: outValue,
      status,
      relErrorPct: err.pct,
      valueText: formatFloatValue(outValue, spec, status),
      relErrorText: err.text,
    };
  }

  const onSubnormalGrid = unbiasedExp < spec.minNormalExp;
  const targetLsbExp = onSubnormalGrid
    ? spec.minNormalExp - spec.fracBits
    : unbiasedExp - spec.fracBits;
  const shift = targetLsbExp - lsbExp;

  let roundedSig: bigint;
  let isExact = false;

  if (shift <= 0) {
    roundedSig = sig << BigInt(-shift);
    isExact = true;
  } else if (shift > sigBitLen) {
    // Strictly less than half of the target LSB step.
    roundedSig = 0n;
    isExact = false;
  } else {
    const shifted = sig >> BigInt(shift);
    const remMask = (1n << BigInt(shift)) - 1n;
    const rem = sig & remMask;
    const half = 1n << BigInt(shift - 1);
    isExact = rem === 0n;
    const roundUp = rem > half || (rem === half && (shifted & 1n) === 1n);
    roundedSig = roundUp ? shifted + 1n : shifted;
  }

  if (roundedSig === 0n) {
    const outValue = negative ? -0 : 0;
    const status: QuantStatus = 'underflow';
    const err = formatRelativeError(input, outValue, status);
    return {
      spec,
      value: outValue,
      status,
      relErrorPct: err.pct,
      valueText: formatFloatValue(outValue, spec, status),
      relErrorText: err.text,
    };
  }

  const normalThreshold = 1n << BigInt(spec.fracBits);

  if (onSubnormalGrid) {
    const outValue = reconstructNumber(negative, roundedSig, targetLsbExp);
    // If rounding carried from the largest subnormal into 2^minNormalExp, classify as normal.
    const status: QuantStatus =
      roundedSig >= normalThreshold ? (isExact ? 'exact' : 'normal') : 'subnormal';
    const err = formatRelativeError(input, outValue, status);
    return {
      spec,
      value: outValue,
      status,
      relErrorPct: err.pct,
      valueText: formatFloatValue(outValue, spec, status),
      relErrorText: err.text,
    };
  }

  let finalExp = unbiasedExp;
  let finalSig = roundedSig;
  const carryThreshold = 1n << BigInt(spec.fracBits + 1);

  if (finalSig >= carryThreshold) {
    finalSig >>= 1n;
    finalExp += 1;
  }

  const mantMask = normalThreshold - 1n;
  const mant = finalSig & mantMask;
  const e4m3NaN = !spec.hasInf && finalExp === spec.maxExp && mant === mantMask;

  if (finalExp > spec.maxExp || e4m3NaN) {
    const status: QuantStatus = spec.hasInf ? 'overflow-inf' : 'overflow-e4m3';
    const outValue = negative ? -Infinity : Infinity;
    const err = formatRelativeError(input, outValue, status);
    return {
      spec,
      value: outValue,
      status,
      relErrorPct: err.pct,
      valueText: formatFloatValue(outValue, spec, status),
      relErrorText: err.text,
    };
  }

  const outValue = reconstructNumber(negative, finalSig, finalExp - spec.fracBits);
  const status: QuantStatus = isExact ? 'exact' : 'normal';
  const err = formatRelativeError(input, outValue, status);
  return {
    spec,
    value: outValue,
    status,
    relErrorPct: err.pct,
    valueText: formatFloatValue(outValue, spec, status),
    relErrorText: err.text,
  };
}

function parseInputText(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'nan') return NaN;
  if (lower === 'inf' || lower === '+inf' || lower === 'infinity' || lower === '+infinity') {
    return Infinity;
  }
  if (lower === '-inf' || lower === '-infinity') return -Infinity;
  const normalized = trimmed.replaceAll(',', '').replaceAll('_', '');
  const parsed = Number(normalized);
  if (Number.isNaN(parsed)) return null;
  return parsed;
}

// Log-scale dynamic range chart geometry
const SVG_W = 640;
const SVG_H = 220;
const CHART_LEFT = 110;
const CHART_RIGHT = 24;
const CHART_TOP = 42;
const CHART_PLOT_W = SVG_W - CHART_LEFT - CHART_RIGHT;
const LOG_MIN = -45;
const LOG_MAX = 40;
const LOG_TICKS: ReadonlyArray<number> = [-45, -30, -15, 0, 15, 30, 40];
const MINOR_GRID: ReadonlyArray<number> = [-40, -35, -25, -20, -10, -5, 5, 10, 20, 25, 35];
const ROW_STEP = 27;
const FIRST_ROW_Y = CHART_TOP + 20;

function logToX(logVal: number): number {
  const clamped = Math.max(LOG_MIN, Math.min(LOG_MAX, logVal));
  return CHART_LEFT + ((clamped - LOG_MIN) / (LOG_MAX - LOG_MIN)) * CHART_PLOT_W;
}

function superscriptNumber(n: number): string {
  const map: Record<string, string> = {
    '-': '⁻',
    '+': '⁺',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  return String(n)
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('');
}

function getStatusPillClass(status: QuantStatus): string {
  switch (status) {
    case 'exact':
    case 'zero':
      return 'viz-status-pill is-success ff-pill';
    case 'normal':
      return 'viz-status-pill is-active ff-pill';
    case 'subnormal':
      return 'viz-status-pill ff-pill ff-pill-subnormal';
    case 'underflow':
      return 'viz-status-pill ff-pill ff-pill-underflow';
    case 'overflow-inf':
    case 'overflow-e4m3':
    case 'inf':
    case 'nan':
      return 'viz-status-pill is-danger ff-pill';
  }
}

function getStatusLabel(status: QuantStatus, isVi: boolean): string {
  switch (status) {
    case 'exact':
    case 'zero':
      return isVi ? 'Chính xác' : 'Exact';
    case 'normal':
      return 'Normal';
    case 'subnormal':
      return 'Subnormal';
    case 'underflow':
      return isVi ? 'Tràn dưới → 0' : 'Underflow → 0';
    case 'overflow-inf':
      return isVi ? 'Tràn trên → Inf' : 'Overflow → Inf';
    case 'overflow-e4m3':
      return isVi ? 'Tràn trên → NaN' : 'Overflow → NaN';
    case 'inf':
      return 'Infinity';
    case 'nan':
      return 'NaN';
  }
}

function getMarkerDotClass(status: QuantStatus): string {
  switch (status) {
    case 'exact':
    case 'zero':
      return 'ff-marker-dot is-success';
    case 'normal':
      return 'ff-marker-dot is-active';
    case 'subnormal':
    case 'underflow':
      return 'ff-marker-dot is-warning';
    case 'overflow-inf':
    case 'overflow-e4m3':
    case 'inf':
    case 'nan':
      return 'ff-marker-dot is-danger';
  }
}

export function FloatFormatsComparator() {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  const [inputText, setInputText] = useState<string>('3.14159265');
  const [activeValue, setActiveValue] = useState<number>(3.14159265);
  const [inputInvalid, setInputInvalid] = useState<boolean>(false);

  const results = useMemo<ReadonlyArray<QuantizedResult>>(
    () => FORMATS.map((spec) => quantizeToFormat(activeValue, spec)),
    [activeValue],
  );

  const chartResults = useMemo<ReadonlyArray<QuantizedResult>>(
    () => results.filter((entry) => entry.spec.plotInRangeChart),
    [results],
  );

  const handleInputChange = (nextRaw: string) => {
    setInputText(nextRaw);
    setInputInvalid(false);
    const parsed = parseInputText(nextRaw);
    if (parsed !== null) {
      setActiveValue(parsed);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseInputText(inputText);
    if (parsed === null) {
      setInputInvalid(true);
      return;
    }
    setInputInvalid(false);
    setActiveValue(parsed);
  };

  const handlePreset = (preset: PresetOption) => {
    setInputText(preset.valueText);
    setActiveValue(preset.numericValue);
    setInputInvalid(false);
  };

  const absInput = Math.abs(activeValue);
  const hasLogMarker = Number.isFinite(absInput) && absInput > 0;
  const rawLogMag = hasLogMarker ? Math.log10(absInput) : null;
  const markerOutLeft = rawLogMag !== null && rawLogMag < LOG_MIN;
  const markerOutRight = rawLogMag !== null && rawLogMag > LOG_MAX;
  const markerX = rawLogMag !== null ? logToX(rawLogMag) : null;
  const markerLabelText =
    rawLogMag === null
      ? ''
      : markerOutLeft
        ? `< 10${superscriptNumber(LOG_MIN)}`
        : markerOutRight
          ? `> 10${superscriptNumber(LOG_MAX)}`
          : `|x| = 10^${rawLogMag.toFixed(1)}`;
  const markerLabelWidth = Math.max(70, markerLabelText.length * 6.2 + 12);
  const markerLabelX =
    markerX === null
      ? 0
      : Math.max(
          CHART_LEFT,
          Math.min(SVG_W - CHART_RIGHT - markerLabelWidth, markerX - markerLabelWidth / 2),
        );

  const legend = (
    <div className="viz-legend-items">
      <span className="viz-legend-item">
        <span className="viz-swatch ff-sw-sign" aria-hidden="true" />
        {isVi ? 'Bit dấu (s)' : 'Sign bit (s)'}
      </span>
      <span className="viz-legend-item">
        <span className="viz-swatch ff-sw-exp" aria-hidden="true" />
        {isVi ? 'Bit mũ (E)' : 'Exponent bits (E)'}
      </span>
      <span className="viz-legend-item">
        <span className="viz-swatch ff-sw-frac" aria-hidden="true" />
        {isVi ? 'Bit phần thập phân (f)' : 'Fraction bits (f)'}
      </span>
      <span className="viz-legend-item">
        <span className="viz-swatch ff-sw-normal" aria-hidden="true" />
        {isVi ? 'Miền chuẩn (normal)' : 'Normal range'}
      </span>
      <span className="viz-legend-item">
        <span className="viz-swatch ff-sw-subnormal" aria-hidden="true" />
        {isVi ? 'Miền dưới chuẩn (subnormal)' : 'Subnormal range'}
      </span>
    </div>
  );

  return (
    <VizFrame
      figNumber="02"
      title={
        isVi
          ? 'So sánh 6 định dạng floating-point: FP64 → FP8'
          : 'Comparing 6 Floating-Point Formats: FP64 to FP8'
      }
      subtitle={
        isVi
          ? 'Nhập một giá trị thực để so sánh phân bổ bit, giá trị sau làm tròn, sai số tương đối và dải biểu diễn từ FP64 xuống FP8.'
          : 'Enter a real value to compare bit allocation, rounded value, relative error, and representable range from FP64 down to FP8.'
      }
      legend={legend}
      caption={
        isVi
          ? 'Thanh phân bổ bit dùng chung thang 64 bit để thấy rõ BF16 giữ nguyên 8 bit mũ của FP32 và E5M2 giữ nguyên 5 bit mũ của FP16. Riêng FP8 (E4M3) chỉ có 4 bit mũ (256 tổ hợp bit): nếu dành trọn bậc mũ cao nhất cho ±Infinity và NaN như IEEE 754 thì trần hữu hạn chỉ còn 240, nên thiết kế E4M3 lược bỏ ±Infinity (chỉ chừa đúng một mẫu bit cho mỗi dấu làm NaN) để nâng trần lên 448 — giá trị vượt 448 sẽ chuyển thành NaN (hoặc bão hòa ở 448 tùy chế độ phần cứng) thay vì +Infinity.'
          : "Bit bars share a 64-bit scale to show how BF16 preserves FP32's 8-bit exponent and E5M2 preserves FP16's 5-bit exponent. Because FP8 (E4M3) has only 4 exponent bits (256 bit patterns), reserving the entire top exponent for ±Infinity and NaN like IEEE 754 would cap finite values at 240; instead E4M3 omits ±Infinity (reserving just one bit pattern per sign for NaN) to raise its finite ceiling to 448 — values above 448 become NaN (or saturate at 448 in saturating hardware modes) rather than +Infinity."
      }
      className="ff-frame"
    >
      {/* Controls & Presets */}
      <form className="ff-controls" onSubmit={handleSubmit} noValidate>
        <div className="ff-input-group">
          <label className="ff-input-label" htmlFor="ff-test-value">
            {isVi ? 'Giá trị kiểm thử' : 'Test value'}
          </label>
          <div className="ff-input-row">
            <input
              id="ff-test-value"
              type="text"
              inputMode="decimal"
              className={`ff-input${inputInvalid ? ' is-invalid' : ''}`}
              value={inputText}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="3.14159265"
              aria-invalid={inputInvalid}
              aria-describedby={inputInvalid ? 'ff-input-error' : undefined}
            />
            <button type="submit" className="viz-btn viz-btn-primary">
              {isVi ? 'Áp dụng' : 'Apply'}
            </button>
          </div>
          {inputInvalid ? (
            <span id="ff-input-error" className="ff-input-error">
              {isVi
                ? 'Vui lòng nhập số hợp lệ (ví dụ: 0.1, 1e-5, 65504).'
                : 'Enter a valid number (for example: 0.1, 1e-5, 65504).'}
            </span>
          ) : null}
        </div>

        <div className="ff-presets" role="group" aria-label={isVi ? 'Giá trị mẫu' : 'Preset values'}>
          {PRESETS.map((preset) => {
            const isActive =
              Number.isNaN(preset.numericValue) && Number.isNaN(activeValue)
                ? true
                : preset.numericValue === activeValue &&
                  Object.is(preset.numericValue, activeValue);
            return (
              <button
                key={preset.valueText}
                type="button"
                className={`viz-chip${isActive ? ' is-active' : ''}`}
                onClick={() => handlePreset(preset)}
              >
                {isVi ? preset.labelVi : preset.labelEn}
              </button>
            );
          })}
        </div>
      </form>

      {/* Part 1: Aligned Bit-Budget Anatomy & Quantization Rows */}
      <section className="ff-section" aria-label={isVi ? 'Cấu trúc bit và kết quả lượng tử hóa' : 'Bit budget and quantization results'}>
        <div className="ff-section-head">
          <span className="ff-section-title">
            {isVi
              ? '1 · Phân bổ bit (thang 64 bit) & giá trị sau làm tròn'
              : '1 · Bit allocation (64-bit scale) & rounded values'}
          </span>
        </div>

        <div className="ff-table-head" aria-hidden="true">
          <span>{isVi ? 'Định dạng' : 'Format'}</span>
          <span>{isVi ? 'Phân bổ bit (thang 64 bit)' : 'Bit budget (64-bit scale)'}</span>
          <span className="ff-align-right">{isVi ? 'Giá trị lưu' : 'Quantized'}</span>
          <span className="ff-align-right">{isVi ? 'Sai số' : 'Rel. err'}</span>
          <span>{isVi ? 'Trạng thái' : 'Status'}</span>
        </div>

        <div className="ff-rows">
          {results.map((entry) => {
            const { spec } = entry;
            const signPct = (1 / 64) * 100;
            const expPct = (spec.expBits / 64) * 100;
            const fracPct = (spec.fracBits / 64) * 100;
            const layoutTitle = isVi
              ? `${spec.label}: 1 bit dấu + ${spec.expBits} bit mũ + ${spec.fracBits} bit phần thập phân = ${spec.totalBits} bit (bias ${spec.bias}, tối đa ${spec.maxFiniteText})`
              : `${spec.label}: 1 sign + ${spec.expBits} exponent + ${spec.fracBits} fraction = ${spec.totalBits} bits (bias ${spec.bias}, max ${spec.maxFiniteText})`;

            return (
              <div key={spec.id} className="ff-row">
                <div className="ff-format-cell">
                  <div className="ff-format-name-line">
                    <strong className="ff-format-name">{spec.label}</strong>
                  </div>
                  <span className="ff-format-bits">
                    1+{spec.expBits}+{spec.fracBits} · {spec.totalBits} {isVi ? 'bit' : 'bits'} · bias {spec.bias}
                  </span>
                </div>

                <div className="ff-bar-cell" title={layoutTitle}>
                  <div className="ff-bar-track">
                    <div className="ff-bar-segments">
                      <span
                        className="ff-seg ff-seg-sign"
                        style={{ width: `${signPct}%` }}
                      />
                      <span
                        className="ff-seg ff-seg-exp"
                        style={{ width: `${expPct}%` }}
                      />
                      <span
                        className="ff-seg ff-seg-frac"
                        style={{ width: `${fracPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="ff-val-cell ff-align-right">
                  <span className="ff-mobile-label">{isVi ? 'Giá trị:' : 'Value:'}</span>
                  <code className="ff-mono-val">{entry.valueText}</code>
                </div>

                <div className="ff-err-cell ff-align-right">
                  <span className="ff-mobile-label">{isVi ? 'Sai số:' : 'Error:'}</span>
                  <span
                    className={`ff-err-val${
                      entry.relErrorPct === 0
                        ? ' is-zero'
                        : entry.relErrorPct !== null && entry.relErrorPct >= 1
                          ? ' is-high'
                          : ''
                    }`}
                  >
                    {entry.relErrorText}
                  </span>
                </div>

                <div className="ff-status-cell">
                  <span className={getStatusPillClass(entry.status)}>
                    {getStatusLabel(entry.status, isVi)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Part 2: Log-Scale Dynamic Range SVG Chart */}
      <section className="ff-section" aria-label={isVi ? 'Biểu đồ dải động thang log10' : 'Log10 dynamic range chart'}>
        <div className="ff-section-head">
          <span className="ff-section-title">
            {isVi ? '2 · Dải động dương theo thang log₁₀ (10⁻⁴⁵ → 10⁴⁰)' : '2 · Positive dynamic range on log₁₀ scale (10⁻⁴⁵ → 10⁴⁰)'}
          </span>
          <span className="ff-fp64-badge">
            {isVi ? 'FP64 mở rộng tới 10⁻³²⁴ … 10⁺³⁰⁸' : 'FP64 extends to 10⁻³²⁴ … 10⁺³⁰⁸'}
          </span>
        </div>

        <div className="ff-chart-wrap">
          <svg
            className="ff-chart-svg"
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            role="img"
            aria-label={
              isVi
                ? 'Biểu đồ so sánh dải động chuẩn và subnormal của FP32, BF16, FP16, FP8 E5M2 và FP8 E4M3 từ 10 mũ âm 45 đến 10 mũ dương 40'
                : 'Dynamic range chart comparing normal and subnormal ranges of FP32, BF16, FP16, FP8 E5M2, and FP8 E4M3 from 10 to the -45 through 10 to the +40'
            }
          >
            {/* Plot background */}
            <rect
              x={CHART_LEFT}
              y={CHART_TOP}
              width={CHART_PLOT_W}
              height={ROW_STEP * chartResults.length + 12}
              rx={6}
              className="ff-plot-bg"
            />

            {/* Minor vertical gridlines */}
            {MINOR_GRID.map((tick) => {
              const x = logToX(tick);
              return (
                <line
                  key={`minor-${tick}`}
                  x1={x}
                  y1={CHART_TOP}
                  x2={x}
                  y2={CHART_TOP + ROW_STEP * chartResults.length + 12}
                  className="ff-grid-minor"
                />
              );
            })}

            {/* Major vertical gridlines & tick labels */}
            {LOG_TICKS.map((tick) => {
              const x = logToX(tick);
              const axisBottom = CHART_TOP + ROW_STEP * chartResults.length + 12;
              return (
                <g key={`tick-${tick}`}>
                  <line
                    x1={x}
                    y1={CHART_TOP}
                    x2={x}
                    y2={axisBottom}
                    className={tick === 0 ? 'ff-grid-zero' : 'ff-grid-major'}
                  />
                  <line x1={x} y1={axisBottom} x2={x} y2={axisBottom + 4} className="ff-axis-tick" />
                  <text x={x} y={axisBottom + 18} textAnchor="middle" className="ff-axis-label">
                    {`10${superscriptNumber(tick)}`}
                  </text>
                </g>
              );
            })}

            {/* Axis caption */}
            <text
              x={CHART_LEFT + CHART_PLOT_W / 2}
              y={SVG_H - 4}
              textAnchor="middle"
              className="ff-axis-caption"
            >
              {isVi ? 'Độ lớn giá trị dương |x| (thang log₁₀)' : 'Positive magnitude |x| (log₁₀ scale)'}
            </text>

            {/* Note inside top-left above labels */}
            <text x={CHART_LEFT - 10} y={CHART_TOP - 10} textAnchor="end" className="ff-chart-note">
              {isVi ? 'Định dạng' : 'Format'}
            </text>

            {/* Bars for FP32, BF16, FP16, E5M2, E4M3 */}
            {chartResults.map((entry, idx) => {
              const { spec } = entry;
              const yCenter = FIRST_ROW_Y + idx * ROW_STEP;
              const barH = 12;
              const barY = yCenter - barH / 2;

              const subX1 = logToX(Math.log10(spec.minSubnormal));
              const normX1 = logToX(Math.log10(spec.minNormal));
              const normX2 = logToX(Math.log10(spec.maxFinite));

              const subW = Math.max(2, normX1 - subX1);
              const normW = Math.max(2, normX2 - normX1);

              return (
                <g key={spec.id}>
                  <text
                    x={CHART_LEFT - 10}
                    y={yCenter + 4}
                    textAnchor="end"
                    className="ff-row-label"
                  >
                    {spec.label}
                  </text>

                  {/* Subnormal extension */}
                  <rect
                    x={subX1}
                    y={barY}
                    width={subW}
                    height={barH}
                    rx={2}
                    className="ff-range-subnormal"
                  >
                    <title>
                      {`${spec.label} subnormal: ${spec.minSubnormal.toExponential(2)} → ${spec.minNormal.toExponential(2)}`}
                    </title>
                  </rect>

                  {/* Normal range */}
                  <rect
                    x={normX1}
                    y={barY}
                    width={normW}
                    height={barH}
                    rx={2.5}
                    className="ff-range-normal"
                  >
                    <title>
                      {`${spec.label} normal: ${spec.minNormal.toExponential(2)} → ${spec.maxFiniteText}`}
                    </title>
                  </rect>

                  {/* Subtle right-hand max marker label for narrow formats */}
                  {spec.maxExp <= 15 ? (
                    <text x={normX2 + 6} y={yCenter + 3.5} className="ff-range-max-label">
                      {spec.maxFiniteText}
                    </text>
                  ) : null}
                </g>
              );
            })}

            {/* Live vertical marker line for |activeValue| */}
            {markerX !== null ? (
              <g>
                <line
                  x1={markerX}
                  y1={CHART_TOP - 8}
                  x2={markerX}
                  y2={CHART_TOP + ROW_STEP * chartResults.length + 12}
                  className="ff-marker-line"
                />
                <rect
                  x={markerLabelX}
                  y={CHART_TOP - 30}
                  width={markerLabelWidth}
                  height={20}
                  rx={10}
                  className="ff-marker-pill"
                />
                <text
                  x={markerLabelX + markerLabelWidth / 2}
                  y={CHART_TOP - 16.5}
                  textAnchor="middle"
                  className="ff-marker-pill-text"
                >
                  {markerLabelText}
                </text>

                {chartResults.map((entry, idx) => {
                  const yCenter = FIRST_ROW_Y + idx * ROW_STEP;
                  return (
                    <circle
                      key={`dot-${entry.spec.id}`}
                      cx={markerX}
                      cy={yCenter}
                      r={4}
                      className={getMarkerDotClass(entry.status)}
                    >
                      <title>{`${entry.spec.label}: ${getStatusLabel(entry.status, isVi)}`}</title>
                    </circle>
                  );
                })}
              </g>
            ) : (
              <text
                x={CHART_LEFT + CHART_PLOT_W / 2}
                y={CHART_TOP - 14}
                textAnchor="middle"
                className="ff-chart-note"
              >
                {activeValue === 0
                  ? isVi
                    ? '|x| = 0 (nằm ngoài trục log₁₀)'
                    : '|x| = 0 (outside log₁₀ axis)'
                  : isVi
                    ? 'Giá trị không hữu hạn — không đặt mốc trên trục log₁₀'
                    : 'Non-finite input — no marker on log₁₀ axis'}
              </text>
            )}
          </svg>
        </div>
      </section>
    </VizFrame>
  );
}
