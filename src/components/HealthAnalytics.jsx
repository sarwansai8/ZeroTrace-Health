import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area 
} from 'recharts';
import { HiOutlineChartBar, HiOutlineTrendingUp, HiOutlineHeart, HiOutlineArrowSmUp, HiOutlineArrowSmDown } from 'react-icons/hi';
import './HealthAnalytics.css';

export default function HealthAnalytics({ records }) {
  // Mock data mapping if records don't have vitals_json yet
  const mockMetrics = [
    { date: '2023-10-01', bp: 118, bpm: 72, temp: 98.4 },
    { date: '2023-11-15', bp: 122, bpm: 75, temp: 98.6 },
    { date: '2024-01-10', bp: 120, bpm: 70, temp: 98.2 },
    { date: '2024-03-05', bp: 125, bpm: 82, temp: 99.1 },
    { date: '2024-04-18', bp: 119, bpm: 71, temp: 98.5 },
  ];

  // In a real app, we'd extract this from records.vitals_json
  const data = records?.length > 0 
    ? records
        .filter(r => r.vitals_json)
        .map(r => ({
          date: new Date(r.upload_date).toLocaleDateString(),
          bp: r.vitals_json.bp_systolic || 0,
          bpm: r.vitals_json.bpm || 0,
          temp: r.vitals_json.temp || 0,
        }))
        .reverse()
    : mockMetrics;

  const latest = data[data.length - 1];
  const previous = data[data.length - 2] || latest;

  const getTrend = (curr, prev) => {
    if (curr > prev) return { icon: <HiOutlineArrowSmUp />, class: 'trend-up' };
    if (curr < prev) return { icon: <HiOutlineArrowSmDown />, class: 'trend-down' };
    return { icon: null, class: 'trend-stable' };
  };

  return (
    <div className="analytics-view animate-fadeIn">
      <div className="grid-3 mb-xl">
        <div className="stat-card">
          <div className="stat-label">
            <HiOutlineHeart className="mr-xs" /> Heart Rate
          </div>
          <div className="stat-value">{latest.bpm} <span className="unit">BPM</span></div>
          <div className={`stat-sub ${getTrend(latest.bpm, previous.bpm).class}`}>
            {getTrend(latest.bpm, previous.bpm).icon} 
            {Math.abs(latest.bpm - previous.bpm)} from last visit
          </div>
        </div>
        
        <div className="stat-card">
          <div className="stat-label">Blood Pressure</div>
          <div className="stat-value">{latest.bp} <span className="unit">SYS</span></div>
          <div className={`stat-sub ${getTrend(latest.bp, previous.bp).class}`}>
            {getTrend(latest.bp, previous.bp).icon}
            {Math.abs(latest.bp - previous.bp)} mmHg change
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Body Temp</div>
          <div className="stat-value">{latest.temp} <span className="unit">°F</span></div>
          <div className="stat-sub">Stable</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card chart-card">
          <div className="flex-between mb-lg">
            <h4><HiOutlineTrendingUp className="mr-xs" /> Vitals History</h4>
            <div className="badge badge-verified">Last 6 Months</div>
          </div>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorBp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-cyan)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="var(--color-cyan)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="date" stroke="var(--color-text-muted)" fontSize={12} />
                <YAxis stroke="var(--color-text-muted)" fontSize={12} />
                <Tooltip 
                  contentStyle={{ 
                    background: 'var(--color-bg-card)', 
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-text-primary)'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="bp" 
                  stroke="var(--color-cyan)" 
                  fillOpacity={1} 
                  fill="url(#colorBp)" 
                  strokeWidth={3}
                />
                <Area 
                  type="monotone" 
                  dataKey="bpm" 
                  stroke="var(--color-violet)" 
                  fillOpacity={0} 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card chart-card">
          <div className="flex-between mb-lg">
            <h4><HiOutlineChartBar className="mr-xs" /> Health Score Distribution</h4>
            <div className="badge badge-doctor">Projected</div>
          </div>
          <div className="metrics-list">
            <div className="metric-item">
              <div className="flex-between mb-xs">
                <span>Cardiovascular Health</span>
                <span>88%</span>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{ width: '88%' }}></div></div>
            </div>
            <div className="metric-item">
              <div className="flex-between mb-xs">
                <span>Respiratory Stability</span>
                <span>94%</span>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{ width: '94%', background: 'var(--color-success)' }}></div></div>
            </div>
            <div className="metric-item">
              <div className="flex-between mb-xs">
                <span>Metabolic Status</span>
                <span>76%</span>
              </div>
              <div className="progress-bar"><div className="progress-fill" style={{ width: '76%', background: 'var(--color-warning)' }}></div></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
