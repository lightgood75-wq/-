import React, { useState, useEffect } from 'react';
import { Terminal, RefreshCw, Trash2, Filter, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { LogEntry } from '../types/bot';

export const LogsTab: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterLevel, setFilterLevel] = useState<'all' | 'info' | 'success' | 'warn' | 'error'>('all');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/logs');
      const data = await res.json();
      if (data.ok && Array.isArray(data.logs)) {
        setLogs(data.logs);
      }
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 3000); // Auto-refresh every 3s
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter((l) => (filterLevel === 'all' ? true : l.level === filterLevel));

  return (
    <div className="space-y-4" dir="rtl">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">لاگ‌های زنده سیستم (System Logs)</h2>
            <p className="text-xs text-slate-400">پایش لحظه‌ای درخواست‌های دریافتی، فراخوانی هوش مصنوعی و خطاهای تلگرام</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Level Filter */}
          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white"
          >
            <option value="all">همه لاگ‌ها</option>
            <option value="info">اطلاعات (Info)</option>
            <option value="success">موفقیت (Success)</option>
            <option value="error">خطاها (Errors)</option>
          </select>

          <button
            onClick={fetchLogs}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Logs Feed Container */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 font-mono text-xs max-h-[550px] overflow-y-auto space-y-2">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            هیچ لاگی ثبت نشده است. فعالیت جدیدی در تلگرام انجام دهید تا اینجا ثبت شود.
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={log.id}
              className={`p-3 rounded-xl border flex items-start justify-between gap-3 ${
                log.level === 'error'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : log.level === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-300'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-500 font-mono">{log.timestamp}</span>
                  <span className="text-[10px] uppercase font-bold bg-slate-800 px-2 py-0.5 rounded text-sky-400">
                    {log.type}
                  </span>
                </div>
                <p className="text-xs leading-relaxed font-sans">{log.message}</p>
                {log.details && (
                  <pre className="text-[10px] bg-slate-950 p-2 rounded border border-slate-800/80 text-slate-400 overflow-x-auto max-w-full">
                    {JSON.stringify(log.details, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
