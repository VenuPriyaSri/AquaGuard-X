import React, { useMemo, useState } from 'react';
import { useAquaGuard } from '../../context/AquaGuardContext';
import type { ActivityLogEntry, AlertSeverity, CallStatus } from '../../types/aquaguard';

type HistoryTab = 'alerts' | 'activity';

export const AlertHistoryPage: React.FC = () => {
  const { state } = useAquaGuard();
  const [activeTab, setActiveTab] = useState<HistoryTab>('alerts');
  const [pondFilter, setPondFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [severityFilter, setSeverityFilter] = useState<'ALL' | AlertSeverity>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CallStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ActivityLogEntry['category']>('ALL');

  const filteredAlerts = useMemo(() => {
    return state.alertHistory.filter((item) => {
      if (pondFilter !== 'ALL' && item.pondId !== pondFilter) return false;
      if (dateFilter && item.date !== dateFilter) return false;
      if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
      if (statusFilter !== 'ALL' && item.callStatus !== statusFilter) return false;
      return true;
    });
  }, [state.alertHistory, pondFilter, dateFilter, severityFilter, statusFilter]);

  const filteredActivityLogs = useMemo(() => {
    const logs = state.activityLogs || [];
    return logs.filter((item) => {
      if (pondFilter !== 'ALL' && item.pondId !== pondFilter) return false;
      if (dateFilter && item.date !== dateFilter) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      return true;
    });
  }, [state.activityLogs, pondFilter, dateFilter, categoryFilter]);

  const callOutcomes = useMemo(() => {
    let answered = 0;
    let missed = 0;
    let unreachable = 0;
    for (const a of filteredAlerts) {
      if (a.callStatus === 'Answered') answered++;
      else if (a.callStatus === 'Missed') missed++;
      else if (a.callStatus === 'Unreachable') unreachable++;
    }
    return { answered, missed, unreachable };
  }, [filteredAlerts]);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="pb-4 sm:pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#102A43] tracking-tight">Alert History & Logs</h1>
          <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-600">
            Persistent record of pond alerts, automated voice call outcomes, and pond activity logs.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'alerts'
                ? 'bg-[#102A43] text-white'
                : 'text-slate-600 hover:text-[#102A43]'
            }`}
          >
            Alert & Call History
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'activity'
                ? 'bg-[#102A43] text-white'
                : 'text-slate-600 hover:text-[#102A43]'
            }`}
          >
            Pond Activity Logs
          </button>
        </div>
      </div>

      {activeTab === 'alerts' ? (
        <>
          <div className="flex items-center gap-6 text-xs">
            <div>
              <span className="text-slate-500">Answered: </span>
              <span className="font-mono-num font-bold text-[#16A34A]">{callOutcomes.answered}</span>
            </div>
            <div>
              <span className="text-slate-500">Missed: </span>
              <span className="font-mono-num font-bold text-[#D97706]">{callOutcomes.missed}</span>
            </div>
            <div>
              <span className="text-slate-500">Unreachable: </span>
              <span className="font-mono-num font-bold text-[#DC2626]">{callOutcomes.unreachable}</span>
            </div>
          </div>

          {/* Filters */}
          <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
            <div>
              <label htmlFor="ah-pond" className="block text-xs font-medium text-slate-600 mb-1">
                Pond
              </label>
              <select
                id="ah-pond"
                value={pondFilter}
                onChange={(e) => setPondFilter(e.target.value)}
                className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-[#102A43]"
              >
                <option value="ALL">All Ponds</option>
                {state.ponds.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ah-date" className="block text-xs font-medium text-slate-600 mb-1">
                Date
              </label>
              <input
                id="ah-date"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-mono-num text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="ah-severity" className="block text-xs font-medium text-slate-600 mb-1">
                Severity
              </label>
              <select
                id="ah-severity"
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as 'ALL' | AlertSeverity)}
                className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-[#102A43]"
              >
                <option value="ALL">All Severities</option>
                <option value="Warning">Warning</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label htmlFor="ah-status" className="block text-xs font-medium text-slate-600 mb-1">
                Call Status
              </label>
              <select
                id="ah-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | CallStatus)}
                className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-[#102A43]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Answered">Answered</option>
                <option value="Missed">Missed</option>
                <option value="Unreachable">Unreachable</option>
                <option value="SMS Delivered">SMS Delivered</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setPondFilter('ALL');
                  setDateFilter('');
                  setSeverityFilter('ALL');
                  setStatusFilter('ALL');
                }}
                className="w-full h-9 px-3 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#102A43] hover:bg-slate-100"
              >
                Reset Filters
              </button>
            </div>
          </div>

          {/* History Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {filteredAlerts.length === 0 ? (
              <div className="p-8 text-sm text-slate-500 text-center">
                No alert records match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 px-3 font-semibold">Pond Name</th>
                      <th className="py-3 px-3 font-semibold">Alert Type</th>
                      <th className="py-3 px-3 font-semibold">Parameter</th>
                      <th className="py-3 px-3 font-semibold text-right">Value</th>
                      <th className="py-3 px-3 font-semibold">Severity</th>
                      <th className="py-3 px-3 font-semibold">Date</th>
                      <th className="py-3 px-3 font-semibold">Time</th>
                      <th className="py-3 px-3 font-semibold">Contact Name</th>
                      <th className="py-3 px-3 font-semibold">Mobile Number</th>
                      <th className="py-3 px-3 font-semibold">Call Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAlerts.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-medium text-[#102A43] whitespace-nowrap">
                          {item.pondName}
                        </td>
                        <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                          {item.alertType}
                          {item.simulated ? ' (Simulated)' : ''}
                        </td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                          {item.parameterLabel}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#102A43] whitespace-nowrap">
                          {item.value} {item.unit}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              item.severity === 'Critical' ? 'text-[#DC2626]' : 'text-[#D97706]'
                            }`}
                          >
                            {item.severity}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                          {item.date}
                        </td>
                        <td className="py-3 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                          {item.time}
                        </td>
                        <td className="py-3 px-3 text-[#102A43] whitespace-nowrap">
                          {item.contactName}
                        </td>
                        <td className="py-3 px-3 font-mono-num text-slate-600 whitespace-nowrap">
                          {item.mobile}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              item.callStatus === 'Answered' || item.callStatus === 'SMS Delivered'
                                ? 'text-[#16A34A]'
                                : item.callStatus === 'Missed'
                                  ? 'text-[#D97706]'
                                  : item.callStatus === 'Unreachable'
                                    ? 'text-[#DC2626]'
                                    : 'text-slate-600'
                            }`}
                          >
                            {item.callStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            <div>
              <label htmlFor="log-pond" className="block text-xs font-medium text-slate-600 mb-1">
                Pond
              </label>
              <select
                id="log-pond"
                value={pondFilter}
                onChange={(e) => setPondFilter(e.target.value)}
                className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-[#102A43]"
              >
                <option value="ALL">All Ponds</option>
                {state.ponds.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="log-date" className="block text-xs font-medium text-slate-600 mb-1">
                Date
              </label>
              <input
                id="log-date"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-mono-num text-[#102A43]"
              />
            </div>

            <div>
              <label htmlFor="log-cat" className="block text-xs font-medium text-slate-600 mb-1">
                Category
              </label>
              <select
                id="log-cat"
                value={categoryFilter}
                onChange={(e) =>
                  setCategoryFilter(e.target.value as 'ALL' | ActivityLogEntry['category'])
                }
                className="w-full h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-[#102A43]"
              >
                <option value="ALL">All Categories</option>
                <option value="Manual Test">Manual Test</option>
                <option value="Sensor Node">Sensor Node</option>
                <option value="Range Config">Range Config</option>
                <option value="Pond Management">Pond Management</option>
                <option value="Alert Dispatch">Alert Dispatch</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setPondFilter('ALL');
                  setDateFilter('');
                  setCategoryFilter('ALL');
                }}
                className="w-full h-9 px-3 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#102A43] hover:bg-slate-100"
              >
                Reset Filters
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {filteredActivityLogs.length === 0 ? (
              <div className="p-8 text-sm text-slate-500 text-center">
                No activity logs recorded for the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 px-4 font-semibold">Date</th>
                      <th className="py-3 px-4 font-semibold">Time</th>
                      <th className="py-3 px-4 font-semibold">Pond</th>
                      <th className="py-3 px-4 font-semibold">Category</th>
                      <th className="py-3 px-4 font-semibold">Activity Log</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredActivityLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                          {log.date}
                        </td>
                        <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                          {log.time}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#102A43] whitespace-nowrap">
                          {log.pondName}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#0D9488] whitespace-nowrap">
                          {log.category}
                        </td>
                        <td className="py-3 px-4 text-slate-700">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
