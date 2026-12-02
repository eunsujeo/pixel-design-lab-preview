// The two mock weeks from LAND-02's library report.
const data = [
  [16, [24, 42, 38, 55, 60, 89, 66], [54, 36, 41, 46, 50, 72, 62]],
  [23, [27, 49, 41, 58, 67, 103, 75], [82, 43, 47, 39, 60, 56, 70]],
];

const weekdays = ['월', '화', '수', '목', '금', '토', '일'];
const dayISO = day => '2026-11-' + day;

export const periods = data.map(([start]) => ({
  id: dayISO(start),
  label: '11.' + start + '–11.' + (start + 6),
  from: dayISO(start),
  to: dayISO(start + 6),
}));
export const metrics = [
  { id: 'loans', label: '대출' },
  { id: 'returns', label: '반납' },
];
export const unit = '권';
export const defaults = { period: periods[1].id, metric: metrics[0].id };

export function getReport(periodId = defaults.period, metricId = defaults.metric) {
  const periodIndex = periods.findIndex(period => period.id === periodId);
  const metricIndex = metrics.findIndex(metric => metric.id === metricId);
  if (periodIndex < 0 || metricIndex < 0) {
    throw new RangeError('Unknown library period or metric');
  }

  const [start] = data[periodIndex];
  const counts = data[periodIndex][metricIndex + 1];
  const rows = counts.map((count, index) => {
    const day = start + index;
    const weekday = weekdays[index];
    return { date: dayISO(day), weekday, label: '11.' + day + ' ' + weekday, count };
  });
  const total = counts.reduce((sum, count) => sum + count, 0);
  const peak = rows.reduce((largest, row) => row.count > largest.count ? row : largest);
  return {
    period: periods[periodIndex], metric: metrics[metricIndex], rows, total,
    average: total / rows.length, peak, scaleMax: 120,
  };
}
