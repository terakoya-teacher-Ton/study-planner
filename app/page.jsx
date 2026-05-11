'use client';
import dynamic from 'next/dynamic';

// SSRを無効化（localStorageはブラウザのみ）
const StudyPlanner = dynamic(
  () => import('../components/StudyPlanner'),
  { ssr: false, loading: () => (
    <div style={{
      minHeight: '100vh', background: '#0f1117',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div style={{ color: '#8892b0', fontSize: 14 }}>読み込み中...</div>
    </div>
  )}
);

export default function Page() {
  return <StudyPlanner />;
}
