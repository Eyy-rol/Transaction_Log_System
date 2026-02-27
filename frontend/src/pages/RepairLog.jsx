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
  { value: 'Received', label: 'Received' },
  { value: 'Repaired', label: 'Repaired' },
  { value: 'Released', label: 'Released' },
];

export default function RepairLog({ addToast, onDataChange }) {
  const {
    data: repairs, pagination, loading, error,
    page, setPage, search, setSearch, filters, updateFilter, refetch
  } = usePaginatedFetch('/repairs', { status: 'all', date_from: '', date_to: '' });

  const [showReceive, setShowReceive] = useState(false);
  const [showRepair, setShowRepair] = useState(false);
  const [showRelease, setShowRelease] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showView, setShowView] = useState(false);
  const [selected, setSelected] = useState(null);

  const [receiveForm, setReceiveForm] = useState({
    office_name: '', brought_by: '', brought_by_role: 'Office Representative',
    product_name: '', serial_number: '', model_number: '',
    quantity: 1, problem_description: '',
    received_by: '', received_by_role: 'Employee',
    contact_number: '', receive_date: today()
  });
  const [repairForm, setRepairForm] = useState({
    repair_person: '', repair_person_role: 'Employee',
    repair_date: today(), repair_status: 'Fixed', comment: ''
  });
  const [releaseForm, setReleaseForm] = useState({
    released_to: '', released_to_role: 'Office Representative',
    released_by: '', released_by_role: 'Employee', release_date: today()
  });

  const resetReceive = () => setReceiveForm({
    office_name: '', brought_by: '', brought_by_role: 'Office Representative',
    product_name: '', serial_number: '', model_number: '',
    quantity: 1, problem_description: '',
    received_by: '', received_by_role: 'Employee',
    contact_number: '', receive_date: today()
  });

  const handleReceiveSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/repairs', receiveForm);
      addToast('Repair transaction added.', 'success');
      setShowReceive(false);
      resetReceive();
      refetch(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleRepairSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/repairs/${selected.id}/repair`, repairForm);
      addToast('Repair details saved.', 'success');
      setShowRepair(false); refetch(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleReleaseSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/repairs/${selected.id}/release`, releaseForm);
      addToast('Item released.', 'success');
      setShowRelease(false); refetch(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleDelete = async (password) => {
    await api.delete(`/repairs/${selected.id}`, { admin_password: password });
    addToast('Record deleted.', 'success');
    refetch(); onDataChange();
  };

  const openRepair = (r) => {
    setSelected(r);
    setRepairForm({ repair_person: r.repair_person || '', repair_person_role: 'Employee', repair_date: r.repair_date?.split('T')[0] || today(), repair_status: r.repair_status || 'Fixed', comment: r.comment || '' });
    setShowRepair(true);
  };

  const openRelease = (r) => {
    setSelected(r);
    setReleaseForm({ released_to: '', released_to_role: 'Office Representative', released_by: '', released_by_role: 'Employee', release_date: today() });
    setShowRelease(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Repair Log</h2>
          <p className="text-sm text-gray-500">Manage equipment repair transactions</p>
        </div>
        <button onClick={() => setShowReceive(true)} className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Receive Item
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
                <th className="table-th">Office</th>
                <th className="table-th">Product</th>
                <th className="table-th">Brought By</th>
                <th className="table-th">Problem</th>
                <th className="table-th">Received By</th>
                <th className="table-th">Date</th>
                <th className="table-th">Status</th>
                <th className="table-th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={9} className="table-td text-center py-12"><Spinner /></td></tr>
              ) : error ? (
                <tr><td colSpan={9} className="table-td text-center py-12 text-red-500">{error}</td></tr>
              ) : repairs.length === 0 ? (
                <tr><td colSpan={9} className="table-td text-center py-12 text-gray-400">No records found.</td></tr>
              ) : repairs.map(r => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="table-td font-mono text-xs text-gray-400">#{r.id}</td>
                  <td className="table-td font-semibold">{r.office_name}</td>
                  <td className="table-td">
                    <div className="font-medium">{r.product_name}</div>
                    {r.serial_number && <div className="text-xs text-gray-400">SN: {r.serial_number}</div>}
                    {r.model_number && <div className="text-xs text-gray-400">Model: {r.model_number}</div>}
                  </td>
                  <td className="table-td">{r.brought_by}</td>
                  <td className="table-td max-w-xs"><p className="truncate text-sm text-gray-600" title={r.problem_description}>{r.problem_description}</p></td>
                  <td className="table-td">{r.received_by}</td>
                  <td className="table-td whitespace-nowrap text-xs">{r.receive_date?.split('T')[0]}</td>
                  <td className="table-td"><Badge label={r.status} /></td>
                  <td className="table-td">
                    <div className="flex gap-1 flex-wrap">
                      <button onClick={() => { setSelected(r); setShowView(true); }} className="text-xs px-2 py-1 rounded bg-gray-100 hover:bg-gray-200 text-gray-700">View</button>
                      {r.status === 'Received' && <button onClick={() => openRepair(r)} className="text-xs px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-700">Repair</button>}
                      {r.status === 'Repaired' && <button onClick={() => openRelease(r)} className="text-xs px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-700">Release</button>}
                      <button onClick={() => { setSelected(r); setShowDelete(true); }} className="text-xs px-2 py-1 rounded bg-red-100 hover:bg-red-200 text-red-700">Delete</button>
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

      {/* RECEIVE MODAL */}
      <Modal isOpen={showReceive} onClose={() => setShowReceive(false)} title="Receive Item for Repair" size="lg">
        <form onSubmit={handleReceiveSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Office Name *</label><input className="input-field" required value={receiveForm.office_name} onChange={e => setReceiveForm({...receiveForm, office_name: e.target.value})} placeholder="e.g. IT Department" /></div>
            <div><label className="label">Person Who Brought Item *</label><input className="input-field" required value={receiveForm.brought_by} onChange={e => setReceiveForm({...receiveForm, brought_by: e.target.value})} placeholder="Full name" /></div>
            <div><label className="label">Product Name *</label><input className="input-field" required value={receiveForm.product_name} onChange={e => setReceiveForm({...receiveForm, product_name: e.target.value})} placeholder="e.g. HP Laptop" /></div>
            <div><label className="label">Quantity</label><input type="number" min="1" className="input-field" value={receiveForm.quantity} onChange={e => setReceiveForm({...receiveForm, quantity: e.target.value})} /></div>
            <div><label className="label">Serial Number</label><input className="input-field" value={receiveForm.serial_number} onChange={e => setReceiveForm({...receiveForm, serial_number: e.target.value})} placeholder="Optional" /></div>
            <div><label className="label">Model</label><input className="input-field" value={receiveForm.model_number} onChange={e => setReceiveForm({...receiveForm, model_number: e.target.value})} placeholder="Optional" /></div>
            <div className="col-span-2"><label className="label">Problem Description</label><textarea rows={2} className="input-field resize-none" value={receiveForm.problem_description} onChange={e => setReceiveForm({...receiveForm, problem_description: e.target.value})} placeholder="Describe the issue..." /></div>
            <div><label className="label">Received By *</label><input className="input-field" required value={receiveForm.received_by} onChange={e => setReceiveForm({...receiveForm, received_by: e.target.value})} placeholder="Employee/OJT name" /></div>
            <div><label className="label">Role</label><select className="input-field" value={receiveForm.received_by_role} onChange={e => setReceiveForm({...receiveForm, received_by_role: e.target.value})}><option>Employee</option><option>OJT</option></select></div>
            <div><label className="label">Contact Number</label><input className="input-field" value={receiveForm.contact_number} onChange={e => setReceiveForm({...receiveForm, contact_number: e.target.value})} placeholder="Optional" /></div>
            <div><label className="label">Date *</label><input type="date" className="input-field" required value={receiveForm.receive_date} onChange={e => setReceiveForm({...receiveForm, receive_date: e.target.value})} /></div>
          </div>
          <div className="flex gap-2 pt-2"><button type="submit" className="btn-primary flex-1">Submit</button><button type="button" onClick={() => setShowReceive(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>

      {/* REPAIR MODAL */}
      <Modal isOpen={showRepair} onClose={() => setShowRepair(false)} title={`Repair — #${selected?.id} ${selected?.product_name || ''}`} size="md">
        <form onSubmit={handleRepairSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Repair Person *</label><input className="input-field" required value={repairForm.repair_person} onChange={e => setRepairForm({...repairForm, repair_person: e.target.value})} /></div>
            <div><label className="label">Role</label><select className="input-field" value={repairForm.repair_person_role} onChange={e => setRepairForm({...repairForm, repair_person_role: e.target.value})}><option>Employee</option><option>OJT</option></select></div>
            <div><label className="label">Repair Date *</label><input type="date" className="input-field" required value={repairForm.repair_date} onChange={e => setRepairForm({...repairForm, repair_date: e.target.value})} /></div>
            <div><label className="label">Status *</label><select className="input-field" value={repairForm.repair_status} onChange={e => setRepairForm({...repairForm, repair_status: e.target.value})}><option>Fixed</option><option>Unserviceable</option></select></div>
            <div className="col-span-2"><label className="label">Comment</label><textarea rows={2} className="input-field resize-none" value={repairForm.comment} onChange={e => setRepairForm({...repairForm, comment: e.target.value})} /></div>
          </div>
          <div className="flex gap-2"><button type="submit" className="btn-warning flex-1">Save Repair</button><button type="button" onClick={() => setShowRepair(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>

      {/* RELEASE MODAL */}
      <Modal isOpen={showRelease} onClose={() => setShowRelease(false)} title={`Release — #${selected?.id}`} size="md">
        <form onSubmit={handleReleaseSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Received By (Claimant) *</label><input className="input-field" required value={releaseForm.released_to} onChange={e => setReleaseForm({...releaseForm, released_to: e.target.value})} /></div>
            <div><label className="label">Released By *</label><input className="input-field" required value={releaseForm.released_by} onChange={e => setReleaseForm({...releaseForm, released_by: e.target.value})} /></div>
            <div><label className="label">Release Date *</label><input type="date" className="input-field" required value={releaseForm.release_date} onChange={e => setReleaseForm({...releaseForm, release_date: e.target.value})} /></div>
          </div>
          <div className="flex gap-2"><button type="submit" className="btn-success flex-1">Release Item</button><button type="button" onClick={() => setShowRelease(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>

      {/* VIEW MODAL */}
      <Modal isOpen={showView} onClose={() => setShowView(false)} title={`Record #${selected?.id}`} size="lg">
        {selected && (
          <div className="space-y-4">
            <Section title="Receive Info">
              <Field label="Office" value={selected.office_name} />
              <Field label="Brought By" value={selected.brought_by} />
              <Field label="Product" value={selected.product_name} />
              <Field label="Serial / Model" value={[selected.serial_number, selected.model_number].filter(Boolean).join(' / ') || '—'} />
              <Field label="Quantity" value={selected.quantity} />
              <Field label="Problem" value={selected.problem_description || '—'} />
              <Field label="Received By" value={`${selected.received_by} (${selected.received_by_role})`} />
              <Field label="Contact" value={selected.contact_number || '—'} />
              <Field label="Date" value={selected.receive_date?.split('T')[0]} />
              <Field label="Status" value={<Badge label={selected.status} />} />
            </Section>
            {selected.repair_person && (
              <Section title="Repair Info">
                <Field label="Repair Person" value={selected.repair_person} />
                <Field label="Date" value={selected.repair_date?.split('T')[0]} />
                <Field label="Status" value={<Badge label={selected.repair_status} />} />
                <Field label="Comment" value={selected.comment || '—'} />
              </Section>
            )}
            {selected.released_to && (
              <Section title="Release Info">
                <Field label="Released To" value={selected.released_to} />
                <Field label="Released By" value={selected.released_by} />
                <Field label="Date" value={selected.release_date?.split('T')[0]} />
              </Section>
            )}
          </div>
        )}
      </Modal>

      <PasswordConfirm isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDelete} title="Delete Repair Record" />
    </div>
  );
}

function Spinner() {
  return <div className="inline-block w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />;
}
function Section({ title, children }) {
  return <div><h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{title}</h3><div className="bg-gray-50 rounded-lg p-4 grid grid-cols-2 gap-3">{children}</div></div>;
}
function Field({ label, value }) {
  return <div><p className="text-xs text-gray-400 mb-0.5">{label}</p><p className="text-sm font-semibold text-gray-800">{value}</p></div>;
}
