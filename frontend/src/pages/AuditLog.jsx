import React, { useState } from 'react';
import { usePaginatedFetch } from '../utils/usePaginatedFetch';
import Modal from '../components/Modal';
import SearchFilterBar, { FilterSelect, DateRangeFilter } from '../components/SearchFilterBar';
import Pagination from '../components/Pagination';

const ACTION_OPTIONS = [
  { value: 'all', label: 'All Actions' },
  { value: 'CREATE_REPAIR', label: 'Create Repair' },
  { value: 'UPDATE_REPAIR', label: 'Update Repair' },
  { value: 'RELEASE_REPAIR', label: 'Release Repair' },
  { value: 'DELETE_REPAIR', label: 'Delete Repair' },
  { value: 'CREATE_BORROW', label: 'Create Borrow' },
  { value: 'RETURN_BORROW', label: 'Return Borrow' },
  { value: 'DELETE_BORROW', label: 'Delete Borrow' },
];

const ACTION_COLORS = {
  CREATE_REPAIR: 'bg-blue-100 text-blue-700',
  UPDATE_REPAIR: 'bg-amber-100 text-amber-700',
  RELEASE_REPAIR: 'bg-emerald-100 text-emerald-700',
  DELETE_REPAIR: 'bg-red-100 text-red-700',
  CREATE_BORROW: 'bg-purple-100 text-purple-700',
  RETURN_BORROW: 'bg-emerald-100 text-emerald-700',
  DELETE_BORROW: 'bg-red-100 text-red-700',
};

export default function AuditLog() {
  const {
    data, pagination, loading, error,
    page, setPage, search, setSearch, filters, updateFilter
  } = usePaginatedFetch('/audit-log', { action: 'all', date_from: '', date_to: '' });

  const [selected, setSelected] = useState(null);
  const [showSnapshot, setShowSnapshot] = useState(false);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Audit Log</h2>
        <p className="text-sm text-gray-500">Full record of all admin actions</p>
      </div>

      <SearchFilterBar search={search} onSearch={setSearch}>
        <FilterSelect label="Action" value={filters.action} onChange={v => updateFilter('action', v)} options={ACTION_OPTIONS} />
        <DateRangeFilter dateFrom={filters.date_from} dateTo={filters.date_to} onDateFrom={v => updateFilter('date_from', v)} onDateTo={v => updateFilter('date_to', v)} />
      </SearchFilterBar>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">ID</th>
                <th className="table-th">Admin</th>
                <th className="table-th">Action</th>
                <th className="table-th">Target</th>
                <th className="table-th">IP Address</th>
                <th className="table-th">Timestamp</th>
                <th className="table-th">Snapshot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="table-td text-center py-12">
                  <div className="inline-block w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                </td></tr>
              ) : error ? (
                <tr><td colSpan={7} className="table-td text-center py-12 text-red-500">{error}</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={7} className="table-td text-center py-12 text-gray-400">No audit records yet.</td></tr>
              ) : data.map(log => (
                <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                  <td className="table-td font-mono text-xs text-gray-400">#{log.id}</td>
                  <td className="table-td">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold text-gray-600">
                        {log.admin_username?.[0]?.toUpperCase()}
                      </div>
                      <span className="font-semibold text-sm">{log.admin_username}</span>
                    </div>
                  </td>
                  <td className="table-td">
                    <span className={`badge ${ACTION_COLORS[log.action] || 'bg-gray-100 text-gray-700'}`}>
                      {log.action.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="table-td">
                    <div className="text-xs">
                      <span className="font-mono text-gray-500 capitalize">{log.target_type?.replace(/_/g, ' ')}</span>
                      <span className="ml-1 text-gray-400">#{log.target_id}</span>
                    </div>
                  </td>
                  <td className="table-td font-mono text-xs text-gray-500">{log.ip_address || '—'}</td>
                  <td className="table-td text-xs whitespace-nowrap text-gray-600">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="table-td">
                    {log.snapshot ? (
                      <button
                        onClick={() => { setSelected(log); setShowSnapshot(true); }}
                        className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center gap-1"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View
                      </button>
                    ) : (
                      <span className="text-xs text-gray-300">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pagination && (
          <div className="px-4 py-3 border-t border-gray-100">
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        )}
      </div>

      {/* Snapshot Modal */}
      <Modal isOpen={showSnapshot} onClose={() => setShowSnapshot(false)} title={`Snapshot — ${selected?.action?.replace(/_/g, ' ')} #${selected?.target_id}`} size="lg">
        {selected?.snapshot && (
          <div className="space-y-3">
            <div className="flex gap-3 flex-wrap text-xs">
              <span className="bg-gray-100 rounded-lg px-3 py-1.5 text-gray-600">
                <span className="font-bold">Admin:</span> {selected.admin_username}
              </span>
              <span className="bg-gray-100 rounded-lg px-3 py-1.5 text-gray-600">
                <span className="font-bold">Time:</span> {new Date(selected.created_at).toLocaleString()}
              </span>
              <span className="bg-gray-100 rounded-lg px-3 py-1.5 text-gray-600">
                <span className="font-bold">IP:</span> {selected.ip_address || 'unknown'}
              </span>
            </div>
            <div className="bg-gray-900 rounded-xl p-4 overflow-auto max-h-96">
              <pre className="text-xs text-emerald-300 font-mono whitespace-pre-wrap break-words">
                {JSON.stringify(
                  typeof selected.snapshot === 'string' ? JSON.parse(selected.snapshot) : selected.snapshot,
                  null, 2
                )}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
