import React, { useState } from 'react';
import { api } from '../utils/api';
import { usePaginatedFetch } from '../utils/usePaginatedFetch';
import Modal from '../components/Modal';
import PasswordConfirm from '../components/PasswordConfirm';
import Badge from '../components/Badge';
import SearchFilterBar, { FilterSelect, DateRangeFilter } from '../components/SearchFilterBar';
import Pagination from '../components/Pagination';

const today = () => new Date().toISOString().split('T')[0];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'Borrowed', label: 'Borrowed' },
  { value: 'Returned', label: 'Returned' },
];

export default function BorrowLog({ addToast, onDataChange }) {
  const {
    data: borrows, pagination, loading, error,
    page, setPage, search, setSearch, filters, updateFilter, refetch
  } = usePaginatedFetch('/borrows', { status: 'all', date_from: '', date_to: '' });

  const [showBorrow, setShowBorrow] = useState(false);
  const [showReturn, setShowReturn] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showView, setShowView] = useState(false);
  const [selected, setSelected] = useState(null);

  const [borrowForm, setBorrowForm] = useState({
    borrower_name: '', released_by: '', item_name: '', quantity: 1, borrow_date: today()
  });
  const [returnForm, setReturnForm] = useState({ received_by: '', return_date: today() });

  const handleBorrowSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/borrows', borrowForm);
      addToast('Borrow transaction created.', 'success');
      setShowBorrow(false);
      setBorrowForm({ borrower_name: '', released_by: '', item_name: '', quantity: 1, borrow_date: today() });
      refetch(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/borrows/${selected.id}/return`, returnForm);
      addToast('Return recorded.', 'success');
      setShowReturn(false); refetch(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleDelete = async (password) => {
    await api.delete(`/borrows/${selected.id}`, { admin_password: password });
    addToast('Record deleted.', 'success');
    refetch(); onDataChange();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Borrow Log</h2>
          <p className="text-sm text-gray-500">Track borrowed items and returns</p>
        </div>
        <button onClick={() => setShowBorrow(true)} className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Borrow
        </button>
      </div>

      <SearchFilterBar search={search} onSearch={setSearch}>
        <FilterSelect label="Status" value={filters.status} onChange={v => updateFilter('status', v)} options={STATUS_OPTIONS} />
        <DateRangeFilter dateFrom={filters.date_from} dateTo={filters.date_to} onDateFrom={v => updateFilter('date_from', v)} onDateTo={v => updateFilter('date_to', v)} />
      </SearchFilterBar>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">ID</th>
                <th className="table-th">Borrower</th>
                <th className="table-th">Item</th>
                <th className="table-th">Qty</th>
                <th className="table-th">Released By</th>
                <th className="table-th">Date</th>
                <th className="table-th">Status</th>
                <th className="table-th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="table-td text-center py-12"><Spinner /></td></tr>
              ) : error ? (
                <tr><td colSpan={8} className="table-td text-center py-12 text-red-500">{error}</td></tr>
              ) : borrows.length === 0 ? (
                <tr><td colSpan={8} className="table-td text-center py-12 text-gray-400">No records found.</td></tr>
              ) : borrows.map(b => (
                <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                  <td className="table-td font-mono text-xs text-gray-400">#{b.id}</td>
                  <td className="table-td font-semibold">{b.borrower_name}</td>
                  <td className="table-td">{b.item_name}</td>
                  <td className="table-td">{b.quantity}</td>
                  <td className="table-td">{b.released_by}</td>
                  <td className="table-td whitespace-nowrap text-xs">{b.borrow_date?.split('T')[0]}</td>
                  <td className="table-td"><Badge label={b.status} /></td>
                  <td className="table-td">
                    <div className="flex gap-1 flex-wrap">
                      <button onClick={() => { setSelected(b); setShowView(true); }} className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700">View</button>
                      {b.status === 'Borrowed' && (
                        <button onClick={() => { setSelected(b); setReturnForm({ received_by: '', return_date: today() }); setShowReturn(true); }} className="text-xs px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-700">Return</button>
                      )}
                      <button onClick={() => { setSelected(b); setShowDelete(true); }} className="text-xs px-2 py-1 rounded bg-red-100 hover:bg-red-200 text-red-700">Delete</button>
                    </div>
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

      {/* BORROW MODAL */}
      <Modal isOpen={showBorrow} onClose={() => setShowBorrow(false)} title="New Borrow Transaction" size="md">
        <form onSubmit={handleBorrowSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Borrower Name *</label><input className="input-field" required value={borrowForm.borrower_name} onChange={e => setBorrowForm({...borrowForm, borrower_name: e.target.value})} /></div>
            <div><label className="label">Released By *</label><input className="input-field" required value={borrowForm.released_by} onChange={e => setBorrowForm({...borrowForm, released_by: e.target.value})} /></div>
            <div><label className="label">Item Name *</label><input className="input-field" required value={borrowForm.item_name} onChange={e => setBorrowForm({...borrowForm, item_name: e.target.value})} /></div>
            <div><label className="label">Quantity</label><input type="number" min="1" className="input-field" value={borrowForm.quantity} onChange={e => setBorrowForm({...borrowForm, quantity: e.target.value})} /></div>
            <div className="col-span-2"><label className="label">Date *</label><input type="date" className="input-field" required value={borrowForm.borrow_date} onChange={e => setBorrowForm({...borrowForm, borrow_date: e.target.value})} /></div>
          </div>
          <div className="flex gap-2"><button type="submit" className="btn-primary flex-1">Submit</button><button type="button" onClick={() => setShowBorrow(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>

      {/* RETURN MODAL */}
      <Modal isOpen={showReturn} onClose={() => setShowReturn(false)} title={`Return — ${selected?.item_name || ''}`} size="sm">
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <div><label className="label">Person Who Received Return *</label><input className="input-field" required value={returnForm.received_by} onChange={e => setReturnForm({...returnForm, received_by: e.target.value})} /></div>
          <div><label className="label">Return Date *</label><input type="date" className="input-field" required value={returnForm.return_date} onChange={e => setReturnForm({...returnForm, return_date: e.target.value})} /></div>
          <div className="flex gap-2"><button type="submit" className="btn-success flex-1">Confirm Return</button><button type="button" onClick={() => setShowReturn(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>

      {/* VIEW MODAL */}
      <Modal isOpen={showView} onClose={() => setShowView(false)} title={`Borrow Record #${selected?.id}`} size="md">
        {selected && (
          <div className="bg-gray-50 rounded-lg p-4 grid grid-cols-2 gap-3">
            <Field label="Borrower" value={selected.borrower_name} />
            <Field label="Item" value={selected.item_name} />
            <Field label="Quantity" value={selected.quantity} />
            <Field label="Released By" value={selected.released_by} />
            <Field label="Borrow Date" value={selected.borrow_date?.split('T')[0]} />
            <Field label="Status" value={<Badge label={selected.status} />} />
            {selected.status === 'Returned' && <>
              <Field label="Returned To" value={selected.returned_received_by || '—'} />
              <Field label="Return Date" value={selected.return_date?.split('T')[0] || '—'} />
            </>}
          </div>
        )}
      </Modal>

      <PasswordConfirm isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDelete} title="Delete Borrow Record" />
    </div>
  );
}

function Spinner() {
  return <div className="inline-block w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />;
}
function Field({ label, value }) {
  return <div><p className="text-xs text-gray-400 mb-0.5">{label}</p><p className="text-sm font-semibold text-gray-800">{value}</p></div>;
}
