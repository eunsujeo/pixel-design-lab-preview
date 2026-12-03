import React, { useEffect, useRef, useState } from 'react';
import { chart, enhance } from '@pixel-commons/core';
import '@pixel-commons/core/style.css';

const weeks = [[12, null, 0], [4, 0, 9]];
const labels = ['월', '화', '수'];

export default function WeeklyVolume() {
  const root = useRef(null);
  const host = useRef(null);
  const graph = useRef(null);
  const [week, setWeek] = useState(0);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const dispose = enhance(root.current);
    graph.current = chart(host.current, {
      type: 'bar', title: '주간 처리량', unit: '건', labels, values: weeks[0]
    });
    return () => {
      graph.current.destroy();
      graph.current = null;
      dispose();
    };
  }, []);

  useEffect(() => { graph.current?.update({ values: weeks[week] }); }, [week]);

  return (
    <section ref={root} aria-label="주간 처리량" className="pc-panel"
             data-palette="slate" data-theme={dark ? 'dark' : 'light'} data-pixel="quiet">
      <h2>주간 처리량</h2>
      <button className="pc-button" type="button" onClick={() => setWeek(w => 1 - w)}>
        {week === 0 ? '다음 주 보기' : '첫 주 보기'}
      </button>
      <button className="pc-button" type="button" aria-pressed={dark} onClick={() => setDark(!dark)}>어두운 테마</button>
      <div ref={host} />
      <p role="status">{week + 1}주차 · {weeks[week].map((v, i) => labels[i] + ' ' + (v === null ? '미수집' : v + '건')).join(', ')}</p>
    </section>
  );
}
