import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowDownWideNarrow, Plus, RotateCcw, X } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';
import { VizFrame } from './VizFrame';
import './StructLayoutLab.css';

type FieldType = 'char' | 'uint16_t' | 'uint32_t' | 'uint64_t';
type PresetId = 'padded' | 'compact' | 'mixed';

interface TypeSpec {
  type: FieldType;
  size: number;
  align: number;
}

interface StructField {
  id: string;
  name: string;
  type: FieldType;
  colorIdx: number;
}

interface PlacedField {
  field: StructField;
  spec: TypeSpec;
  offset: number;
  padBefore: number;
  alignBoundary: number;
}

type MemoryCell =
  | {
      kind: 'data';
      offset: number;
      fieldId: string;
      fieldName: string;
      fieldType: FieldType;
      colorIdx: number;
      fieldOffset: number;
      fieldSize: number;
      fieldAlign: number;
      byteIndex: number;
    }
  | {
      kind: 'internal-pad';
      offset: number;
      targetFieldId: string;
      targetFieldName: string;
      targetFieldType: FieldType;
      targetAlign: number;
    }
  | {
      kind: 'trailing-pad';
      offset: number;
      structAlign: number;
    };

interface LayoutResult {
  fields: PlacedField[];
  cells: MemoryCell[];
  structAlign: number;
  totalSize: number;
  dataBytes: number;
  paddingBytes: number;
  internalPadding: number;
  trailingPadding: number;
  offsetsById: Map<string, number>;
}

const MAX_FIELDS = 6;
const MIN_FIELDS = 1;
const WORD_BYTES = 8;
const FIELD_NAMES = ['a', 'b', 'c', 'd', 'e', 'f'] as const;
const TYPE_LIST: readonly FieldType[] = ['char', 'uint16_t', 'uint32_t', 'uint64_t'];

const TYPE_SPECS: Record<FieldType, TypeSpec> = {
  char: { type: 'char', size: 1, align: 1 },
  uint16_t: { type: 'uint16_t', size: 2, align: 2 },
  uint32_t: { type: 'uint32_t', size: 4, align: 4 },
  uint64_t: { type: 'uint64_t', size: 8, align: 8 },
};

const PRESET_DEFS: Record<PresetId, ReadonlyArray<{ name: string; type: FieldType; colorIdx: number }>> = {
  padded: [
    { name: 'a', type: 'char', colorIdx: 0 },
    { name: 'b', type: 'uint64_t', colorIdx: 1 },
    { name: 'c', type: 'char', colorIdx: 2 },
  ],
  compact: [
    { name: 'b', type: 'uint64_t', colorIdx: 1 },
    { name: 'a', type: 'char', colorIdx: 0 },
    { name: 'c', type: 'char', colorIdx: 2 },
  ],
  mixed: [
    { name: 'a', type: 'char', colorIdx: 0 },
    { name: 'b', type: 'uint32_t', colorIdx: 1 },
    { name: 'c', type: 'uint16_t', colorIdx: 2 },
    { name: 'd', type: 'uint64_t', colorIdx: 3 },
  ],
};

function makePresetFields(preset: PresetId): StructField[] {
  return PRESET_DEFS[preset].map((entry) => ({
    id: `preset-${preset}-${entry.name}`,
    name: entry.name,
    type: entry.type,
    colorIdx: entry.colorIdx,
  }));
}

function computeLayout(fields: readonly StructField[]): LayoutResult {
  const structAlign = fields.reduce((maxAlign, field) => {
    const align = TYPE_SPECS[field.type].align;
    return align > maxAlign ? align : maxAlign;
  }, 1);

  const placedFields: PlacedField[] = [];
  const cells: MemoryCell[] = [];
  const offsetsById = new Map<string, number>();

  let cursor = 0;
  let dataBytes = 0;
  let internalPadding = 0;

  for (const field of fields) {
    const spec = TYPE_SPECS[field.type];
    const pad = (spec.align - (cursor % spec.align)) % spec.align;

    for (let p = 0; p < pad; p += 1) {
      cells.push({
        kind: 'internal-pad',
        offset: cursor + p,
        targetFieldId: field.id,
        targetFieldName: field.name,
        targetFieldType: field.type,
        targetAlign: spec.align,
      });
    }

    internalPadding += pad;
    const offset = cursor + pad;
    offsetsById.set(field.id, offset);

    for (let b = 0; b < spec.size; b += 1) {
      cells.push({
        kind: 'data',
        offset: offset + b,
        fieldId: field.id,
        fieldName: field.name,
        fieldType: field.type,
        colorIdx: field.colorIdx,
        fieldOffset: offset,
        fieldSize: spec.size,
        fieldAlign: spec.align,
        byteIndex: b,
      });
    }

    placedFields.push({
      field,
      spec,
      offset,
      padBefore: pad,
      alignBoundary: spec.align,
    });

    cursor = offset + spec.size;
    dataBytes += spec.size;
  }

  const trailingPadding = (structAlign - (cursor % structAlign)) % structAlign;
  for (let p = 0; p < trailingPadding; p += 1) {
    cells.push({
      kind: 'trailing-pad',
      offset: cursor + p,
      structAlign,
    });
  }

  const totalSize = cursor + trailingPadding;
  const paddingBytes = totalSize - dataBytes;

  return {
    fields: placedFields,
    cells,
    structAlign,
    totalSize,
    dataBytes,
    paddingBytes,
    internalPadding,
    trailingPadding,
    offsetsById,
  };
}

function formatBytes(count: number, isVi: boolean): string {
  if (isVi) return `${count} byte`;
  return `${count} ${count === 1 ? 'byte' : 'bytes'}`;
}

function formatPct(part: number, total: number): string {
  if (total <= 0) return '0%';
  const raw = (part / total) * 100;
  return Number.isInteger(raw) ? `${raw}%` : `${raw.toFixed(1)}%`;
}

function fieldsMatchPreset(fields: readonly StructField[], preset: PresetId): boolean {
  const def = PRESET_DEFS[preset];
  if (fields.length !== def.length) return false;
  return fields.every((f, idx) => f.name === def[idx].name && f.type === def[idx].type);
}

function isSortedDescending(fields: readonly StructField[]): boolean {
  for (let i = 1; i < fields.length; i += 1) {
    const prev = TYPE_SPECS[fields[i - 1].type];
    const curr = TYPE_SPECS[fields[i].type];
    if (curr.align > prev.align || (curr.align === prev.align && curr.size > prev.size)) {
      return false;
    }
  }
  return true;
}

function pickNextFieldName(fields: readonly StructField[]): string {
  const used = new Set(fields.map((f) => f.name));
  for (const name of FIELD_NAMES) {
    if (!used.has(name)) return name;
  }
  return FIELD_NAMES[fields.length % FIELD_NAMES.length];
}

function pickNextColorIdx(fields: readonly StructField[]): number {
  const used = new Set(fields.map((f) => f.colorIdx));
  for (let i = 0; i < MAX_FIELDS; i += 1) {
    if (!used.has(i)) return i;
  }
  return fields.length % MAX_FIELDS;
}

export function StructLayoutLab() {
  const { locale } = useLocale();
  const isVi = locale === 'vi';

  const [activePreset, setActivePreset] = useState<PresetId>('padded');
  const [fields, setFields] = useState<StructField[]>(() => makePresetFields('padded'));
  const [nextUid, setNextUid] = useState<number>(1);
  const [selectedOffset, setSelectedOffset] = useState<number | null>(null);
  const [hoveredOffset, setHoveredOffset] = useState<number | null>(null);
  const [hoveredFieldId, setHoveredFieldId] = useState<string | null>(null);

  const layout = useMemo(() => computeLayout(fields), [fields]);
  const isModified = useMemo(
    () => !fieldsMatchPreset(fields, activePreset),
    [fields, activePreset]
  );
  const alreadySorted = useMemo(() => isSortedDescending(fields), [fields]);

  const rowCount = Math.max(1, Math.ceil(layout.totalSize / WORD_BYTES));

  const inspectedOffset = hoveredOffset ?? selectedOffset;
  const inspectedCell =
    inspectedOffset !== null && inspectedOffset >= 0 && inspectedOffset < layout.cells.length
      ? layout.cells[inspectedOffset]
      : null;

  const activeHighlightFieldId =
    hoveredFieldId ?? (inspectedCell?.kind === 'data' ? inspectedCell.fieldId : null);

  const handleSelectPreset = (preset: PresetId) => {
    setActivePreset(preset);
    setFields(makePresetFields(preset));
    setSelectedOffset(null);
    setHoveredOffset(null);
    setHoveredFieldId(null);
  };

  const handleReset = () => {
    setFields(makePresetFields(activePreset));
    setSelectedOffset(null);
    setHoveredOffset(null);
    setHoveredFieldId(null);
  };

  const handleSortOptimal = () => {
    if (alreadySorted) return;
    setFields((prev) =>
      prev
        .map((field, index) => ({ field, index }))
        .sort((a, b) => {
          const specA = TYPE_SPECS[a.field.type];
          const specB = TYPE_SPECS[b.field.type];
          if (specB.align !== specA.align) return specB.align - specA.align;
          if (specB.size !== specA.size) return specB.size - specA.size;
          return a.index - b.index;
        })
        .map((entry) => entry.field)
    );
    setSelectedOffset(null);
    setHoveredOffset(null);
  };

  const handleTypeChange = (id: string, nextType: FieldType) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, type: nextType } : f)));
    setSelectedOffset(null);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const next = prev.slice();
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setSelectedOffset(null);
  };

  const handleRemove = (id: string) => {
    if (fields.length <= MIN_FIELDS) return;
    setFields((prev) => prev.filter((f) => f.id !== id));
    setSelectedOffset(null);
    if (hoveredFieldId === id) setHoveredFieldId(null);
  };

  const handleAddField = () => {
    if (fields.length >= MAX_FIELDS) return;
    const name = pickNextFieldName(fields);
    const colorIdx = pickNextColorIdx(fields);
    setFields((prev) => [
      ...prev,
      {
        id: `custom-${nextUid}`,
        name,
        type: 'char',
        colorIdx,
      },
    ]);
    setNextUid((n) => n + 1);
    setSelectedOffset(null);
  };

  const handleCellClick = (offset: number) => {
    setSelectedOffset((prev) => (prev === offset ? null : offset));
  };

  const getCellTooltip = (cell: MemoryCell): string => {
    if (cell.kind === 'data') {
      return isVi
        ? `Byte +${cell.offset} · ${cell.fieldType} ${cell.fieldName} · offsetof = ${cell.fieldOffset} · byte ${cell.byteIndex + 1}/${cell.fieldSize}`
        : `Byte +${cell.offset} · ${cell.fieldType} ${cell.fieldName} · offsetof = ${cell.fieldOffset} · byte ${cell.byteIndex + 1}/${cell.fieldSize}`;
    }
    if (cell.kind === 'internal-pad') {
      return isVi
        ? `Byte +${cell.offset} · Internal padding trước trường ${cell.targetFieldName} (${cell.targetFieldType}, biên ${cell.targetAlign} byte)`
        : `Byte +${cell.offset} · Internal padding before field ${cell.targetFieldName} (${cell.targetFieldType}, ${cell.targetAlign}-byte alignment)`;
    }
    return isVi
      ? `Byte +${cell.offset} · Trailing padding ở cuối struct (căn bội số của alignof = ${cell.structAlign})`
      : `Byte +${cell.offset} · Trailing padding at end of struct (multiple of alignof = ${cell.structAlign})`;
  };

  const defaultSummary = useMemo(() => {
    if (layout.paddingBytes === 0) {
      return isVi
        ? `Không có struct padding: mọi trường nằm liền nhau và sizeof (${layout.totalSize}) đã chia hết cho alignof = ${layout.structAlign}.`
        : `No struct padding: all fields pack tightly and sizeof (${layout.totalSize}) is already a multiple of alignof = ${layout.structAlign}.`;
    }
    if (layout.internalPadding > 0 && layout.trailingPadding > 0) {
      return isVi
        ? `Tổng ${formatBytes(layout.paddingBytes, true)}: ${formatBytes(layout.internalPadding, true)} internal padding để căn chỉnh trường và ${formatBytes(layout.trailingPadding, true)} trailing padding để căn mảng.`
        : `Total ${formatBytes(layout.paddingBytes, false)}: ${formatBytes(layout.internalPadding, false)} of internal padding for field alignment and ${formatBytes(layout.trailingPadding, false)} of trailing padding for array alignment.`;
    }
    if (layout.internalPadding > 0) {
      return isVi
        ? `Tổng ${formatBytes(layout.paddingBytes, true)}: toàn bộ là internal padding để căn chỉnh các trường; cuối struct không cần trailing padding.`
        : `Total ${formatBytes(layout.paddingBytes, false)}: all internal padding for field alignment; no trailing padding needed at the end.`;
    }
    return isVi
      ? `Tổng ${formatBytes(layout.paddingBytes, true)}: không còn internal padding giữa các trường, chỉ còn trailing padding để căn bội số của alignof = ${layout.structAlign}.`
      : `Total ${formatBytes(layout.paddingBytes, false)}: zero internal padding between fields, leaving only trailing padding to reach a multiple of alignof = ${layout.structAlign}.`;
  }, [isVi, layout]);

  const dataPct = formatPct(layout.dataBytes, layout.totalSize);
  const padPct = formatPct(layout.paddingBytes, layout.totalSize);

  return (
    <VizFrame
      figNumber="01"
      title={
        isVi
          ? 'Mô phỏng bố trí struct trong bộ nhớ'
          : 'Struct Memory Layout & Padding Lab'
      }
      subtitle={
        isVi
          ? 'Áp dụng quy tắc alignment tự nhiên của C11 trên x86-64 / AArch64 với giả định CHAR_BIT = 8 (1 byte = 8 bit).'
          : 'Applies C11 natural alignment rules on x86-64 / AArch64 assuming CHAR_BIT = 8 (1 byte = 8 bits).'
      }
      legend={
        <div className="viz-legend-items">
          <span className="viz-legend-item">
            <span className="viz-swatch sl-sw-data" />
            {isVi ? 'Trường dữ liệu' : 'Data field'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch sl-sw-internal" />
            {isVi ? 'Internal padding (căn trường)' : 'Internal padding (field alignment)'}
          </span>
          <span className="viz-legend-item">
            <span className="viz-swatch sl-sw-trailing" />
            {isVi ? 'Trailing padding (căn mảng)' : 'Trailing padding (array alignment)'}
          </span>
        </div>
      }
      caption={
        isVi
          ? 'Khi một trường nhỏ đứng trước trường cần alignment lớn hơn, trình biên dịch chèn internal padding vào giữa. Trailing padding ở cuối bảo đảm phần tử kế tiếp trong mảng vẫn giữ đúng biên alignment.'
          : 'When a smaller field precedes one with stricter alignment, the compiler inserts internal padding between them. Trailing padding at the end keeps every subsequent array element properly aligned.'
      }
    >
      {/* Toolbar: presets + layout actions */}
      <div className="viz-toolbar">
        <div
          className="viz-segmented"
          role="group"
          aria-label={isVi ? 'Mẫu struct dựng sẵn' : 'Struct presets'}
        >
          {(['padded', 'compact', 'mixed'] as const).map((presetId) => {
            const label =
              presetId === 'padded'
                ? 'Padded'
                : presetId === 'compact'
                  ? 'Compact'
                  : 'Mixed';
            const isActive = !isModified && activePreset === presetId;
            return (
              <button
                key={presetId}
                type="button"
                className={`viz-seg-btn${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => handleSelectPreset(presetId)}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="viz-action-group">
          <button
            type="button"
            className="viz-btn"
            onClick={handleSortOptimal}
            disabled={alreadySorted}
            title={
              alreadySorted
                ? isVi
                  ? 'Các trường đã được xếp giảm dần theo alignment'
                  : 'Fields are already ordered largest-first'
                : isVi
                  ? 'Sắp xếp ổn định các trường giảm dần theo alignment / kích thước'
                  : 'Stably sort fields descending by alignment and size'
            }
          >
            <ArrowDownWideNarrow size={14} aria-hidden="true" />
            <span>{isVi ? 'Sắp xếp tối ưu' : 'Sort largest-first'}</span>
          </button>
          <button
            type="button"
            className="viz-btn"
            onClick={handleReset}
            disabled={!isModified}
            title={
              isVi
                ? 'Khôi phục lại cấu trúc của preset đang chọn'
                : 'Restore the active preset fields'
            }
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>{isVi ? 'Đặt lại' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Telemetry strip */}
      <div className="viz-telemetry sl-telemetry">
        <div className="viz-metric">
          <span className="viz-metric-label">sizeof</span>
          <span className="viz-metric-value">{formatBytes(layout.totalSize, isVi)}</span>
        </div>
        <div className="viz-metric">
          <span className="viz-metric-label">alignof</span>
          <span className="viz-metric-value">{formatBytes(layout.structAlign, isVi)}</span>
        </div>
        <div className="viz-metric">
          <span className="viz-metric-label">{isVi ? 'Dữ liệu' : 'Data'}</span>
          <span className="viz-metric-value sl-metric-inline">
            <span>{formatBytes(layout.dataBytes, isVi)}</span>
            <span className="sl-metric-pct">{dataPct}</span>
          </span>
        </div>
        <div className="viz-metric">
          <span className="viz-metric-label">{isVi ? 'Đệm' : 'Padding'}</span>
          <span
            className={`viz-metric-value sl-metric-inline${
              layout.paddingBytes === 0 ? ' is-zero' : ' is-padded'
            }`}
          >
            <span>{formatBytes(layout.paddingBytes, isVi)}</span>
            <span className="sl-metric-pct">{padPct}</span>
          </span>
        </div>
      </div>

      {/* Compact interactive struct field list */}
      <div className="sl-editor">
        <div className="sl-editor-head">
          <code className="sl-brace-line">struct Layout &#123;</code>
          <span className="sl-field-count">
            {fields.length}/{MAX_FIELDS} {isVi ? 'trường' : fields.length === 1 ? 'field' : 'fields'}
          </span>
        </div>

        <div className="sl-field-list" role="list" aria-label={isVi ? 'Danh sách trường trong struct' : 'Struct fields'}>
          {fields.map((field, index) => {
            const offset = layout.offsetsById.get(field.id) ?? 0;
            const isHighlighted = activeHighlightFieldId === field.id;
            const swatchVar = `var(--viz-node-${field.colorIdx % MAX_FIELDS})`;
            return (
              <div
                key={field.id}
                role="listitem"
                className={`sl-field-row${isHighlighted ? ' is-highlighted' : ''}`}
                style={{ '--field-color': swatchVar } as React.CSSProperties}
                onMouseEnter={() => setHoveredFieldId(field.id)}
                onMouseLeave={() => setHoveredFieldId(null)}
              >
                <span className="sl-field-swatch" aria-hidden="true" />

                <select
                  className="sl-type-select"
                  value={field.type}
                  onChange={(e) => handleTypeChange(field.id, e.target.value as FieldType)}
                  aria-label={
                    isVi
                      ? `Kiểu dữ liệu của trường ${field.name}`
                      : `Data type for field ${field.name}`
                  }
                >
                  {TYPE_LIST.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <code className="sl-field-name">{field.name};</code>

                <span
                  className="sl-offset-badge"
                  title={
                    isVi
                      ? `offsetof(struct Layout, ${field.name}) = ${offset}`
                      : `offsetof(struct Layout, ${field.name}) = ${offset}`
                  }
                >
                  offsetof = +{offset}
                </span>

                <div className="sl-row-actions">
                  <button
                    type="button"
                    className="sl-icon-btn"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    title={isVi ? `Di chuyển ${field.name} lên` : `Move ${field.name} up`}
                    aria-label={isVi ? `Di chuyển ${field.name} lên` : `Move ${field.name} up`}
                  >
                    <ArrowUp size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="sl-icon-btn"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === fields.length - 1}
                    title={isVi ? `Di chuyển ${field.name} xuống` : `Move ${field.name} down`}
                    aria-label={isVi ? `Di chuyển ${field.name} xuống` : `Move ${field.name} down`}
                  >
                    <ArrowDown size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="sl-icon-btn is-remove"
                    onClick={() => handleRemove(field.id)}
                    disabled={fields.length <= MIN_FIELDS}
                    title={
                      fields.length <= MIN_FIELDS
                        ? isVi
                          ? 'Cần giữ ít nhất 1 trường'
                          : 'At least 1 field is required'
                        : isVi
                          ? `Xóa trường ${field.name}`
                          : `Remove field ${field.name}`
                    }
                    aria-label={isVi ? `Xóa trường ${field.name}` : `Remove field ${field.name}`}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="sl-editor-foot">
          <code className="sl-brace-line">&#125;;</code>
          <button
            type="button"
            className="viz-btn"
            onClick={handleAddField}
            disabled={fields.length >= MAX_FIELDS}
            title={
              fields.length >= MAX_FIELDS
                ? isVi
                  ? 'Đã đạt tối đa 6 trường'
                  : 'Maximum of 6 fields reached'
                : isVi
                  ? 'Thêm một trường char mới vào cuối struct'
                  : 'Append a new char field to the struct'
            }
          >
            <Plus size={14} aria-hidden="true" />
            <span>{isVi ? 'Thêm trường' : 'Add field'}</span>
          </button>
        </div>
      </div>

      {/* Byte-by-byte memory map (8-byte word rows) */}
      <div className="sl-map-panel">
        <div className="sl-map-head">
          <span className="sl-map-title">
            {isVi
              ? 'Bản đồ bộ nhớ từng byte (mỗi hàng 1 word 8 byte)'
              : 'Byte-by-byte memory map (8-byte word rows)'}
          </span>
          {selectedOffset !== null ? (
            <button
              type="button"
              className="sl-clear-btn"
              onClick={() => setSelectedOffset(null)}
            >
              {isVi ? 'Bỏ chọn' : 'Clear'}
            </button>
          ) : null}
        </div>

        <div className="sl-grid-scroll">
          <div
            className="sl-grid"
            role="grid"
            aria-label={
              isVi
                ? 'Sơ đồ bộ nhớ của struct theo từng hàng 8 byte'
                : 'Struct memory grid grouped into 8-byte rows'
            }
          >
            <div className="sl-grid-header" role="row">
              <div className="sl-col-offset" role="columnheader">
                {isVi ? 'Offset' : 'Offset'}
              </div>
              {Array.from({ length: WORD_BYTES }, (_, col) => (
                <div key={col} className="sl-col-head" role="columnheader">
                  {col}
                </div>
              ))}
            </div>

            {Array.from({ length: rowCount }, (_, rowIdx) => {
              const baseOffset = rowIdx * WORD_BYTES;
              return (
                <div key={rowIdx} className="sl-grid-row" role="row">
                  <div className="sl-row-offset" role="rowheader">
                    +{baseOffset}
                  </div>
                  {Array.from({ length: WORD_BYTES }, (_, col) => {
                    const byteOffset = baseOffset + col;
                    const cell = layout.cells[byteOffset];
                    if (!cell) {
                      return (
                        <div
                          key={col}
                          className="sl-cell is-unused"
                          role="gridcell"
                          aria-hidden="true"
                        />
                      );
                    }

                    const isSelected = selectedOffset === cell.offset;
                    const isHovered = hoveredOffset === cell.offset;
                    const isFieldHighlighted =
                      cell.kind === 'data' && activeHighlightFieldId === cell.fieldId;

                    if (cell.kind === 'data') {
                      const swatchVar = `var(--viz-node-${cell.colorIdx % MAX_FIELDS})`;
                      return (
                        <button
                          key={col}
                          type="button"
                          role="gridcell"
                          className={`sl-cell is-data${isSelected ? ' is-selected' : ''}${
                            isHovered ? ' is-hovered' : ''
                          }${isFieldHighlighted ? ' is-field-active' : ''}`}
                          style={{ '--field-color': swatchVar } as React.CSSProperties}
                          title={getCellTooltip(cell)}
                          aria-label={getCellTooltip(cell)}
                          aria-pressed={isSelected}
                          onClick={() => handleCellClick(cell.offset)}
                          onMouseEnter={() => {
                            setHoveredOffset(cell.offset);
                            setHoveredFieldId(cell.fieldId);
                          }}
                          onMouseLeave={() => {
                            setHoveredOffset(null);
                            setHoveredFieldId(null);
                          }}
                          onFocus={() => {
                            setHoveredOffset(cell.offset);
                            setHoveredFieldId(cell.fieldId);
                          }}
                          onBlur={() => {
                            setHoveredOffset(null);
                            setHoveredFieldId(null);
                          }}
                        >
                          <span className="sl-cell-label">{cell.fieldName}</span>
                          <span className="sl-cell-offset">+{cell.offset}</span>
                        </button>
                      );
                    }

                    const padClass =
                      cell.kind === 'internal-pad' ? 'is-internal-pad' : 'is-trailing-pad';
                    return (
                      <button
                        key={col}
                        type="button"
                        role="gridcell"
                        className={`sl-cell ${padClass}${isSelected ? ' is-selected' : ''}${
                          isHovered ? ' is-hovered' : ''
                        }`}
                        title={getCellTooltip(cell)}
                        aria-label={getCellTooltip(cell)}
                        aria-pressed={isSelected}
                        onClick={() => handleCellClick(cell.offset)}
                        onMouseEnter={() => {
                          setHoveredOffset(cell.offset);
                          setHoveredFieldId(null);
                        }}
                        onMouseLeave={() => setHoveredOffset(null)}
                        onFocus={() => {
                          setHoveredOffset(cell.offset);
                          setHoveredFieldId(null);
                        }}
                        onBlur={() => setHoveredOffset(null)}
                      >
                        <span className="sl-cell-label">pad</span>
                        <span className="sl-cell-offset">+{cell.offset}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Single-line live inspector */}
        <div
          className={`sl-inspector${
            inspectedCell?.kind === 'internal-pad'
              ? ' is-internal'
              : inspectedCell?.kind === 'trailing-pad'
                ? ' is-trailing'
                : inspectedCell?.kind === 'data'
                  ? ' is-data'
                  : ''
          }`}
          role="status"
          aria-live="polite"
        >
          {inspectedCell ? (
            inspectedCell.kind === 'data' ? (
              <span>
                <strong>+{inspectedCell.offset}</strong> ·{' '}
                {isVi ? 'Trường' : 'Field'}{' '}
                <code>
                  {inspectedCell.fieldType} {inspectedCell.fieldName}
                </code>{' '}
                · <code>offsetof = {inspectedCell.fieldOffset}</code> ·{' '}
                {isVi
                  ? `byte ${inspectedCell.byteIndex + 1}/${inspectedCell.fieldSize} (biên ${inspectedCell.fieldAlign} byte)`
                  : `byte ${inspectedCell.byteIndex + 1}/${inspectedCell.fieldSize} (${inspectedCell.fieldAlign}-byte aligned)`}
              </span>
            ) : inspectedCell.kind === 'internal-pad' ? (
              <span>
                <strong>+{inspectedCell.offset}</strong> ·{' '}
                {isVi
                  ? `Internal padding trước trường ${inspectedCell.targetFieldName} (${inspectedCell.targetFieldType}) để đạt biên ${inspectedCell.targetAlign} byte.`
                  : `Internal padding before field ${inspectedCell.targetFieldName} (${inspectedCell.targetFieldType}) to reach a ${inspectedCell.targetAlign}-byte boundary.`}
              </span>
            ) : (
              <span>
                <strong>+{inspectedCell.offset}</strong> ·{' '}
                {isVi
                  ? `Trailing padding cuối struct để sizeof chia hết cho alignof = ${inspectedCell.structAlign} (căn mảng).`
                  : `Trailing padding at end of struct so sizeof is a multiple of alignof = ${inspectedCell.structAlign} (array alignment).`}
              </span>
            )
          ) : (
            <span>{defaultSummary}</span>
          )}
        </div>
      </div>
    </VizFrame>
  );
}
