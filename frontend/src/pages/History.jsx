import React, { useState } from 'react';
import { api } from '../utils/api';
import { usePaginatedFetch } from '../utils/usePaginatedFetch';
import Modal from '../components/Modal';
import PasswordConfirm from '../components/PasswordConfirm';
import Badge from '../components/Badge';
import SearchFilterBar, { FilterSelect, DateRangeFilter } from '../components/SearchFilterBar';
import Pagination from '../components/Pagination';

export default function History({ addToast, onDataChange }) {
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'Repair' | 'Borrow'
  const [showDelete, setShowDelete] = useState(false);
  const [showView, setShowView] = useState(false);
  const [selected, setSelected] = useState(null);
  const [selectedType, setSelectedType] = useState(null);

  // Two separate paginated fetches
  const repairs = usePaginatedFetch('/repairs', { status: 'Released', date_from: '', date_to: '' });
  const borrows = usePaginatedFetch('/borrows', { status: 'Returned', date_from: '', date_to: '' });

  const handleDelete = async (password) => {
    if (selectedType === 'Repair') {
      await api.delete(`/repairs/${selected.id}`, { admin_password: password });
    } else {
      await api.delete(`/borrows/${selected.id}`, { admin_password: password });
    }
    addToast('Record deleted.', 'success');
    repairs.refetch(); borrows.refetch(); onDataChange();
  };

  const active = typeFilter === 'Borrow' ? borrows : typeFilter === 'Repair' ? repairs : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900">History</h2>
          <p className="text-sm text-gray-500">Completed transactions</p>
        </div>
        <div className="flex gap-2">
          {['all', 'Repair', 'Borrow'].map(f => (
            <button key={f} onClick={() => setTypeFilter(f)}
              className={`text-sm px-3 py-1.5 rounded-lg font-semibold transition-colors ${typeFilter === f ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-emerald-50 rounded-xl p-4">
          <p className="text-3xl font-extrabold text-emerald-600">{repairs.pagination?.total ?? '—'}</p>
          <p className="text-xs text-gray-500 mt-1">Released Repairs</p>
        </div>
        <div className="bg-purple-50 rounded-xl p-4">
          <p className="text-3xl font-extrabold text-purple-600">{borrows.pagination?.total ?? '—'}</p>
          <p className="text-xs text-gray-500 mt-1">Returned Borrows</p>
        </div>
      </div>

      {/* Repairs table (hidden when Borrow filter active) */}
      {typeFilter !== 'Borrow' && (
        <TableSection
          title="Released Repairs"
          type="Repair"
          hook={repairs}
          onView={(item) => { setSelected(item); setSelectedType('Repair'); setShowView(true); }}
          onDelete={(item) => { setSelected(item); setSelectedType('Repair'); setShowDelete(true); }}
          cols={['ID', 'Product', 'Office', 'Repair Status', 'Released To', 'Release Date']}
          renderRow={(r) => (
            <tr key={r.id} className="hover:bg-gray-50">
              <td className="table-td font-mono text-xs text-gray-400">#{r.id}</td>
              <td className="table-td font-semibold">{r.product_name}</td>
              <td className="table-td">{r.office_name}</td>
              <td className="table-td">{r.repair_status ? <Badge label={r.repair_status} /> : <span className="text-gray-400 text-xs">—</span>}</td>
              <td className="table-td">{r.released_to || '—'}</td>
              <td className="table-td text-xs whitespace-nowrap">{r.release_date?.split('T')[0] || '—'}</td>
            </tr>
          )}
        />
      )}

      {/* Borrows table (hidden when Repair filter active) */}
      {typeFilter !== 'Repair' && (
        <TableSection
          title="Returned Borrows"
          type="Borrow"
          hook={borrows}
          onView={(item) => { setSelected(item); setSelectedType('Borrow'); setShowView(true); }}
          onDelete={(item) => { setSelected(item); setSelectedType('Borrow'); setShowDelete(true); }}
          cols={['ID', 'Borrower', 'Item', 'Qty', 'Returned To', 'Return Date']}
          renderRow={(b) => (
            <tr key={b.id} className="hover:bg-gray-50">
              <td className="table-td font-mono text-xs text-gray-400">#{b.id}</td>
              <td className="table-td font-semibold">{b.borrower_name}</td>
              <td className="table-td">{b.item_name}</td>
              <td className="table-td">{b.quantity}</td>
              <td className="table-td">{b.returned_received_by || '—'}</td>
              <td className="table-td text-xs whitespace-nowrap">{b.return_date?.split('T')[0] || '—'}</td>
            </tr>
          )}
        />
      )}

      {/* VIEW MODAL */}
      <Modal isOpen={showView} onClose={() => setShowView(false)} title={`${selectedType} Record #${selected?.id}`} size="lg">
        {selected && selectedType === 'Repair' && (
          <div className="space-y-4">
            <Section title="Receive Info">
              <Field label="Office" value={selected.office_name} />
              <Field label="Brought By" value={selected.brought_by} />
              <Field label="Product" value={selected.product_name} />
              <Field label="Serial / Model" value={[selected.serial_number, selected.model_number].filter(Boolean).join(' / ') || '—'} />
              <Field label="Quantity" value={selected.quantity} />
              <Field label="Problem" value={selected.problem_description || '—'} />
              <Field label="Received By" value={selected.received_by} />
              <Field label="Contact" value={selected.contact_number || '—'} />
              <Field label="Receive Date" value={selected.receive_date?.split('T')[0]} />
            </Section>
            {selected.repair_person && (
              <Section title="Repair Info">
                <Field label="Repair Person" value={selected.repair_person} />
                <Field label="Repair Date" value={selected.repair_date?.split('T')[0]} />
                <Field label="Repair Status" value={<Badge label={selected.repair_status} />} />
                <Field label="Comment" value={selected.comment || '—'} />
              </Section>
            )}
            <Section title="Release Info">
              <Field label="Released To" value={selected.released_to || '—'} />
              <Field label="Released By" value={selected.released_by || '—'} />
              <Field label="Release Date" value={selected.release_date?.split('T')[0] || '—'} />
            </Section>
          </div>
        )}
        {selected && selectedType === 'Borrow' && (
          <div className="space-y-4">
            <Section title="Borrow Info">
              <Field label="Borrower" value={selected.borrower_name} />
              <Field label="Item" value={selected.item_name} />
              <Field label="Quantity" value={selected.quantity} />
              <Field label="Released By" value={selected.released_by} />
              <Field label="Borrow Date" value={selected.borrow_date?.split('T')[0]} />
            </Section>
            <Section title="Return Info">
              <Field label="Received By" value={selected.returned_received_by || '—'} />
              <Field label="Return Date" value={selected.return_date?.split('T')[0] || '—'} />
            </Section>
          </div>
        )}
      </Modal>

      <PasswordConfirm isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDelete} title="Delete History Record" />
    </div>
  );
}

function TableSection({ title, type, hook, onView, onDelete, cols, renderRow }) {
  const { data, pagination, loading, error, page, setPage, search, setSearch, filters, updateFilter } = hook;

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-gray-600">{title}</h3>
      <SearchFilterBar search={search} onSearch={setSearch}>
        <DateRangeFilter
          dateFrom={filters.date_from} dateTo={filters.date_to}
          onDateFrom={v => updateFilter('date_from', v)} onDateTo={v => updateFilter('date_to', v)}
        />
      </SearchFilterBar>
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {cols.map(c => <th key={c} className="table-th">{c}</th>)}
                <th className="table-th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={cols.length + 1} className="table-td text-center py-10"><div className="inline-block w-5 h-5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></td></tr>
              ) : error ? (
                <tr><td colSpan={cols.length + 1} className="table-td text-center py-10 text-red-500">{error}</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={cols.length + 1} className="table-td text-center py-10 text-gray-400">No records found.</td></tr>
              ) : data.map(item => (
                <React.Fragment key={item.id}>
                  {/* Render the custom row then append action cell */}
                  {React.cloneElement(renderRow(item), {}, ...(renderRow(item).props.children || []),
                    <td key="actions" className="table-td">
                      <div className="flex gap-1">
                        <button onClick={() => onView(item)} className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700">View</button>
                        <button onClick={() => onDelete(item)} className="text-xs px-2 py-1 rounded bg-red-100 hover:bg-red-200 text-red-700">Delete</button>
                      </div>
                    </td>
                  )}
                </React.Fragment>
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
    </div>
  );
}

function Section({ title, children }) {
  return <div><h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{title}</h3><div className="bg-gray-50 rounded-lg p-4 grid grid-cols-2 gap-3">{children}</div></div>;
}
function Field({ label, value }) {
  return <div><p className="text-xs text-gray-400 mb-0.5">{label}</p><p className="text-sm font-semibold text-gray-800">{value}</p></div>;
}
