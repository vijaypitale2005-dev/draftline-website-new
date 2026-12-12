import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import type { AdminEnquiryItem, DateFilterPreset, ProjectRecord } from './types';
import { getDateRangeBounds, isQuotationItem } from './types';

interface SparklineProps {
  values: number[];
  strokeColor?: string;
}

export function KpiSparkline({ values, strokeColor = '#38BDF8' }: SparklineProps) {
  const safeValues = values.length >= 2 ? values : [0, ...(values.length ? values : [0])];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = max - min || 1;
  const width = 88;
  const height = 28;

  const points = safeValues.map((val, idx) => {
    const x = (idx / (safeValues.length - 1)) * width;
    const y = height - 4 - ((val - min) / range) * (height - 8);
    return { x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <defs>
        <linearGradient id={`spark-${strokeColor.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${strokeColor.replace('#', '')})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface BusinessOverviewChartProps {
  enquiries: AdminEnquiryItem[];
  datePreset: DateFilterPreset;
  customStart: string;
  customEnd: string;
}

interface DayBucket {
  key: string;
  label: string;
  enquiries: number;
  quotations: number;
  payments: number;
}

export function BusinessOverviewLineChart({
  enquiries,
  datePreset,
  customStart,
  customEnd,
}: BusinessOverviewChartProps) {
  const reduceMotion = useReducedMotion();
  const [visibleSeries, setVisibleSeries] = useState({
    enquiries: true,
    quotations: true,
    payments: true,
  });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const buckets = useMemo<DayBucket[]>(() => {
    const bounds = getDateRangeBounds(datePreset, customStart, customEnd);
    const nowMs = bounds.endMs;
    let startMs = bounds.startMs;
    if (startMs === 0) {
      // "All Time": span up to last 30 days or earliest record within 90 days
      const thirtyDaysAgo = nowMs - 29 * 24 * 60 * 60 * 1000;
      const validTimestamps = enquiries
        .map((e) => Date.parse(e.submittedAt))
        .filter((t) => !Number.isNaN(t));
      const earliest = validTimestamps.length ? Math.min(...validTimestamps) : thirtyDaysAgo;
      startMs = Math.max(earliest, nowMs - 89 * 24 * 60 * 60 * 1000);
      if (startMs > thirtyDaysAgo) startMs = thirtyDaysAgo;
    }

    const totalDays = Math.max(
      7,
      Math.min(90, Math.ceil((nowMs - startMs) / (24 * 60 * 60 * 1000))),
    );
    const stepDays = totalDays > 35 ? Math.ceil(totalDays / 14) : totalDays > 16 ? 2 : 1;
    const list: DayBucket[] = [];

    for (let offset = totalDays - 1; offset >= 0; offset -= stepDays) {
      const bucketEnd = new Date(nowMs - offset * 24 * 60 * 60 * 1000);
      const bucketStart = new Date(bucketEnd.getTime() - (stepDays - 1) * 24 * 60 * 60 * 1000);
      bucketStart.setHours(0, 0, 0, 0);
      bucketEnd.setHours(23, 59, 59, 999);
      const key = bucketEnd.toISOString().slice(0, 10);
      const label = bucketEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      list.push({
        key,
        label,
        enquiries: 0,
        quotations: 0,
        payments: 0,
      });
    }

    const findBucketIndex = (tsMs: number): number => {
      if (Number.isNaN(tsMs)) return -1;
      for (let i = 0; i < list.length; i += 1) {
        const endTs = Date.parse(`${list[i].key}T23:59:59.999`);
        const prevEnd = i === 0 ? endTs - stepDays * 24 * 60 * 60 * 1000 : Date.parse(`${list[i - 1].key}T23:59:59.999`);
        if (tsMs > prevEnd && tsMs <= endTs) return i;
      }
      return -1;
    };

    for (const item of enquiries) {
      const subIdx = findBucketIndex(Date.parse(item.submittedAt));
      if (subIdx >= 0) {
        list[subIdx].enquiries += 1;
        if (isQuotationItem(item)) {
          list[subIdx].quotations += 1;
        }
      }
      if (item.paidAt || (item.feeInr && item.feeInr > 0)) {
        const payTs = Date.parse(item.paidAt || item.submittedAt);
        const payIdx = findBucketIndex(payTs);
        if (payIdx >= 0) {
          list[payIdx].payments += 1;
        }
      }
    }

    return list;
  }, [enquiries, datePreset, customStart, customEnd]);

  const width = 680;
  const height = 240;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxY = Math.max(
    4,
    ...buckets.flatMap((b) => [
      visibleSeries.enquiries ? b.enquiries : 0,
      visibleSeries.quotations ? b.quotations : 0,
      visibleSeries.payments ? b.payments : 0,
    ]),
  );

  const yTicks = [0, Math.round(maxY / 2), maxY];

  const getCoord = (idx: number, val: number) => {
    const x =
      buckets.length <= 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (buckets.length - 1)) * innerW;
    const y = padTop + innerH - (val / maxY) * innerH;
    return { x, y };
  };

  const buildPath = (vals: number[]) =>
    vals
      .map((v, idx) => {
        const pt = getCoord(idx, v);
        return `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const buildArea = (vals: number[]) => {
    if (vals.length === 0) return '';
    const line = buildPath(vals);
    const last = getCoord(vals.length - 1, 0);
    const first = getCoord(0, 0);
    return `${line} L ${last.x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${first.x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;
  };

  const eqVals = buckets.map((b) => b.enquiries);
  const qtnVals = buckets.map((b) => b.quotations);
  const payVals = buckets.map((b) => b.payments);

  const activeBucket = hoverIdx !== null && buckets[hoverIdx] ? buckets[hoverIdx] : null;
  const labelStride = Math.max(1, Math.ceil(buckets.length / 7));

  return (
    <div className="border border-[#1B3A45] bg-[#0B2027] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16313B] pb-4">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-white">
            Business Overview Analytics
          </h3>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Enquiries, quotations, and verified payments timeline across selected range
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {(
            [
              { key: 'enquiries', label: 'Enquiries', color: '#38BDF8' },
              { key: 'quotations', label: 'Quotations', color: '#E15F09' },
              { key: 'payments', label: 'Payments', color: '#34D399' },
            ] as const
          ).map((series) => {
            const active = visibleSeries[series.key];
            return (
              <button
                key={series.key}
                type="button"
                onClick={() =>
                  setVisibleSeries((prev) => ({ ...prev, [series.key]: !prev[series.key] }))
                }
                className={`inline-flex cursor-pointer items-center gap-2 transition-opacity ${
                  active ? 'opacity-100 text-white' : 'opacity-45 text-[#94A3B8]'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: series.color }}
                />
                <span className="font-medium">{series.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-60 w-full select-none overflow-visible"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="eqAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y = padTop + innerH - (tick / maxY) * innerH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#16313B"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {visibleSeries.enquiries && (
            <>
              <path d={buildArea(eqVals)} fill="url(#eqAreaGrad)" />
              <motion.path
                d={buildPath(eqVals)}
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduceMotion ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </>
          )}

          {visibleSeries.quotations && (
            <motion.path
              d={buildPath(qtnVals)}
              fill="none"
              stroke="#E15F09"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          )}

          {visibleSeries.payments && (
            <motion.path
              d={buildPath(payVals)}
              fill="none"
              stroke="#34D399"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduceMotion ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            />
          )}

          {buckets.map((bucket, idx) => {
            const x = getCoord(idx, 0).x;
            const showLabel = idx % labelStride === 0 || idx === buckets.length - 1;
            const isHovered = hoverIdx === idx;

            return (
              <g key={bucket.key}>
                {showLabel && (
                  <text
                    x={x}
                    y={height - 8}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {bucket.label}
                  </text>
                )}

                {isHovered && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + innerH}
                    stroke="#38BDF8"
                    strokeOpacity="0.45"
                    strokeDasharray="2 2"
                  />
                )}

                {isHovered && visibleSeries.enquiries && (
                  <circle cx={x} cy={getCoord(idx, bucket.enquiries).y} r={4} fill="#38BDF8" />
                )}
                {isHovered && visibleSeries.quotations && (
                  <circle cx={x} cy={getCoord(idx, bucket.quotations).y} r={4} fill="#E15F09" />
                )}
                {isHovered && visibleSeries.payments && (
                  <circle cx={x} cy={getCoord(idx, bucket.payments).y} r={4} fill="#34D399" />
                )}

                <rect
                  x={x - Math.max(10, innerW / Math.max(1, buckets.length) / 2)}
                  y={padTop}
                  width={Math.max(20, innerW / Math.max(1, buckets.length))}
                  height={innerH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        {activeBucket && hoverIdx !== null && (
          <div className="pointer-events-none absolute right-3 top-2 border border-[#1E4B5B] bg-[#061318]/95 px-3 py-2 text-xs shadow-lg">
            <div className="font-mono-tech text-[11px] font-semibold text-[#38BDF8]">
              {activeBucket.label}
            </div>
            <div className="mt-1 space-y-0.5 tabular-nums">
              <div className="flex items-center justify-between gap-4 text-[#CBD5E1]">
                <span>Enquiries</span>
                <span className="font-semibold text-white">{activeBucket.enquiries}</span>
              </div>
              <div className="flex items-center justify-between gap-4 text-[#CBD5E1]">
                <span>Quotations</span>
                <span className="font-semibold text-[#EFA573]">{activeBucket.quotations}</span>
              </div>
              <div className="flex items-center justify-between gap-4 text-[#CBD5E1]">
                <span>Payments</span>
                <span className="font-semibold text-[#34D399]">{activeBucket.payments}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectStatusDonut({ projects }: { projects: ProjectRecord[] }) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const segments = useMemo(() => {
    const planning = projects.filter(
      (p) => p.status === 'Not Started' || p.status === 'Planning',
    ).length;
    const inProgress = projects.filter(
      (p) => p.status === 'In Progress' || p.status === 'Development',
    ).length;
    const testing = projects.filter((p) => p.status === 'Testing').length;
    const completed = projects.filter(
      (p) => p.status === 'Completed' || p.status === 'Delivered',
    ).length;

    return [
      { key: 'Planning', label: 'Planning', count: planning, color: '#38BDF8' },
      { key: 'In Progress', label: 'In Progress', count: inProgress, color: '#E15F09' },
      { key: 'Testing', label: 'Testing', count: testing, color: '#FBBF24' },
      { key: 'Completed', label: 'Completed', count: completed, color: '#34D399' },
    ];
  }, [projects]);

  const total = projects.length;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  const activeSegment = segments.find((s) => s.key === hoveredKey);

  return (
    <div className="flex h-full flex-col justify-between border border-[#1B3A45] bg-[#0B2027] p-5">
      <div className="border-b border-[#16313B] pb-4">
        <h3 className="text-sm font-semibold tracking-tight text-white">Project Status</h3>
        <p className="mt-0.5 text-xs text-[#94A3B8]">
          Active engineering &amp; delivery distribution
        </p>
      </div>

      <div className="my-5 flex items-center justify-center">
        <div className="relative h-44 w-44">
          <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#12303A"
              strokeWidth="18"
            />
            {total > 0 &&
              segments.map((seg) => {
                if (seg.count === 0) return null;
                const fraction = seg.count / total;
                const strokeLength = fraction * circumference;
                const offset = -cumulative * circumference;
                cumulative += fraction;
                const isHighlighted = hoveredKey === seg.key;
                return (
                  <circle
                    key={seg.key}
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={isHighlighted ? '21' : '18'}
                    strokeDasharray={`${strokeLength} ${circumference}`}
                    strokeDashoffset={offset}
                    className="cursor-pointer transition-all duration-200"
                    onMouseEnter={() => setHoveredKey(seg.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                  />
                );
              })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono-tech text-2xl font-bold tabular-nums text-white">
              {activeSegment ? activeSegment.count : total}
            </span>
            <span className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
              {activeSegment ? activeSegment.label : total === 1 ? 'Project' : 'Projects'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 border-t border-[#16313B] pt-4 text-xs">
        {segments.map((seg) => (
          <div
            key={seg.key}
            onMouseEnter={() => setHoveredKey(seg.key)}
            onMouseLeave={() => setHoveredKey(null)}
            className="flex cursor-default items-center justify-between border border-[#16313B] bg-[#071A21]/70 px-2.5 py-2"
          >
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seg.color }} />
              <span className="text-[#CBD5E1]">{seg.label}</span>
            </div>
            <span className="font-mono-tech font-semibold tabular-nums text-white">
              {seg.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
