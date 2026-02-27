import React, { useState, useEffect } from 'react';
import { api } from '../utils/api';
import Modal from '../components/Modal';
import Badge from '../components/Badge';
import SearchFilterBar from '../components/SearchFilterBar';

const today = () => new Date().toISOString().split('T')[0];

export default function Pending({ addToast, onDataChange }) {
  const [pendingRepairs, setPendingRepairs] = useState([]);
  const [pendingBorrows, setPendingBorrows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [showRepair, setShowRepair] = useState(false);
  const [showRelease, setShowRelease] = useState(false);
  const [showReturn, setShowReturn] = useState(false);
  const [selected, setSelected] = useState(null);

  const [repairForm, setRepairForm] = useState({ repair_person: '', repair_person_role: 'Employee', repair_date: today(), repair_status: 'Fixed', comment: '' });
  const [releaseForm, setReleaseForm] = useState({ released_to: '', released_to_role: 'Office Representative', released_by: '', release_date: today() });
  const [returnForm, setReturnForm] = useState({ received_by: '', return_date: today() });

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch all pending — use large limit + filter on status
      const [repairsRes, borrowsRes] = await Promise.all([
        api.get('/repairs?limit=500&status=Received'),
        api.get('/repairs?limit=500&status=Repaired'),
        api.get('/borrows?limit=500&status=Borrowed')
      ].map((p, i) => {
        // The array above is wrong length; map doesn't work right. Use explicit calls instead:
        return Promise.resolve(null);
      }));
      // Explicit calls:
      const [r1, r2, b1] = await Promise.all([
        api.get('/repairs?limit=500&status=Received'),
        api.get('/repairs?limit=500&status=Repaired'),
        api.get('/borrows?limit=500&status=Borrowed'),
      ]);
      setPendingRepairs([...r1.data, ...r2.data]);
      setPendingBorrows(b1.data);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleRepairSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/repairs/${selected.id}/repair`, repairForm);
      addToast('Repair saved.', 'success');
      setShowRepair(false); fetchData(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleReleaseSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/repairs/${selected.id}/release`, releaseForm);
      addToast('Item released.', 'success');
      setShowRelease(false); fetchData(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/borrows/${selected.id}/return`, returnForm);
      addToast('Return recorded.', 'success');
      setShowReturn(false); fetchData(); onDataChange();
    } catch (err) { addToast(err.message, 'error'); }
  };

  const allPending = [
    ...pendingRepairs.map(r => ({ ...r, _type: 'Repair' })),
    ...pendingBorrows.map(b => ({ ...b, _type: 'Borrow' }))
  ].filter(item => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      item._type.toLowerCase().includes(q) ||
      (item.product_name || '').toLowerCase().includes(q) ||
      (item.office_name || '').toLowerCase().includes(q) ||
      (item.brought_by || '').toLowerCase().includes(q) ||
      (item.item_name || '').toLowerCase().includes(q) ||
      (item.borrower_name || '').toLowerCase().includes(q)
    );
  }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Pending</h2>
        <p className="text-sm text-gray-500">Items awaiting action</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Not Yet Repaired', count: pendingRepairs.filter(r => r.status === 'Received').length, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Repaired, Not Released', count: pendingRepairs.filter(r => r.status === 'Repaired').length, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Borrowed, Not Returned', count: pendingBorrows.length, color: 'text-purple-600', bg: 'bg-purple-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4`}>
            <p className={`text-3xl font-extrabold ${s.color}`}>{s.count}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <SearchFilterBar search={search} onSearch={setSearch} />

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="table-th">ID</th>
                <th className="table-th">Type</th>
                <th className="table-th">Details</th>
                <th className="table-th">Status</th>
                <th className="table-th">Date</th>
                <th className="table-th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="table-td text-center py-12"><div className="inline-block w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" /></td></tr>
              ) : allPending.length === 0 ? (
                <tr><td colSpan={6} className="table-td text-center py-12 text-gray-400">
                  {search ? 'No matching items.' : '🎉 No pending items!'}
                </td></tr>
              ) : allPending.map(item => (
                <tr key={`${item._type}-${item.id}`} className="hover:bg-gray-50">
                  <td className="table-td font-mono text-xs text-gray-400">#{item.id}</td>
                  <td className="table-td"><Badge label={item._type} /></td>
                  <td className="table-td">
                    {item._type === 'Repair' ? (
                      <div>
                        <p className="font-semibold text-sm">{item.product_name}</p>
                        <p className="text-xs text-gray-400">{item.office_name} · {item.brought_by}</p>
                      </div>
                    ) : (
                      <div>
                        <p className="font-semibold text-sm">{item.item_name}</p>
                        <p className="text-xs text-gray-400">Borrower: {item.borrower_name}</p>
                      </div>
                    )}
                  </td>
                  <td className="table-td"><Badge label={item.status} /></td>
                  <td className="table-td text-xs whitespace-nowrap">
                    {(item._type === 'Repair' ? item.receive_date : item.borrow_date)?.split('T')[0]}
                  </td>
                  <td className="table-td">
                    <div className="flex gap-1 flex-wrap">
                      {item._type === 'Repair' && item.status === 'Received' && (
                        <button onClick={() => { setSelected(item); setRepairForm({ repair_person: '', repair_person_role: 'Employee', repair_date: today(), repair_status: 'Fixed', comment: '' }); setShowRepair(true); }} className="text-xs px-2 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-700">Repair</button>
                      )}
                      {item._type === 'Repair' && item.status === 'Repaired' && (
                        <button onClick={() => { setSelected(item); setReleaseForm({ released_to: '', released_to_role: 'Office Representative', released_by: '', release_date: today() }); setShowRelease(true); }} className="text-xs px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-700">Release</button>
                      )}
                      {item._type === 'Borrow' && (
                        <button onClick={() => { setSelected(item); setReturnForm({ received_by: '', return_date: today() }); setShowReturn(true); }} className="text-xs px-2 py-1 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-700">Return</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <Modal isOpen={showRepair} onClose={() => setShowRepair(false)} title="Add Repair Details" size="md">
        <form onSubmit={handleRepairSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Repair Person *</label><input className="input-field" required value={repairForm.repair_person} onChange={e => setRepairForm({...repairForm, repair_person: e.target.value})} /></div>
            <div><label className="label">Role</label><select className="input-field" value={repairForm.repair_person_role} onChange={e => setRepairForm({...repairForm, repair_person_role: e.target.value})}><option>Employee</option><option>OJT</option></select></div>
            <div><label className="label">Date *</label><input type="date" className="input-field" required value={repairForm.repair_date} onChange={e => setRepairForm({...repairForm, repair_date: e.target.value})} /></div>
            <div><label className="label">Status *</label><select className="input-field" value={repairForm.repair_status} onChange={e => setRepairForm({...repairForm, repair_status: e.target.value})}><option>Fixed</option><option>Unserviceable</option></select></div>
            <div className="col-span-2"><label className="label">Comment</label><textarea rows={2} className="input-field resize-none" value={repairForm.comment} onChange={e => setRepairForm({...repairForm, comment: e.target.value})} /></div>
          </div>
          <div className="flex gap-2"><button type="submit" className="btn-warning flex-1">Save</button><button type="button" onClick={() => setShowRepair(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>

      <Modal isOpen={showRelease} onClose={() => setShowRelease(false)} title="Release Item" size="md">
        <form onSubmit={handleReleaseSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Received By *</label><input className="input-field" required value={releaseForm.released_to} onChange={e => setReleaseForm({...releaseForm, released_to: e.target.value})} /></div>
            <div><label className="label">Released By *</label><input className="input-field" required value={releaseForm.released_by} onChange={e => setReleaseForm({...releaseForm, released_by: e.target.value})} /></div>
            <div className="col-span-2"><label className="label">Release Date *</label><input type="date" className="input-field" required value={releaseForm.release_date} onChange={e => setReleaseForm({...releaseForm, release_date: e.target.value})} /></div>
          </div>
          <div className="flex gap-2"><button type="submit" className="btn-success flex-1">Release</button><button type="button" onClick={() => setShowRelease(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>

      <Modal isOpen={showReturn} onClose={() => setShowReturn(false)} title="Record Return" size="sm">
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <div><label className="label">Received By *</label><input className="input-field" required value={returnForm.received_by} onChange={e => setReturnForm({...returnForm, received_by: e.target.value})} /></div>
          <div><label className="label">Return Date *</label><input type="date" className="input-field" required value={returnForm.return_date} onChange={e => setReturnForm({...returnForm, return_date: e.target.value})} /></div>
          <div className="flex gap-2"><button type="submit" className="btn-success flex-1">Confirm</button><button type="button" onClick={() => setShowReturn(false)} className="btn-secondary flex-1">Cancel</button></div>
        </form>
      </Modal>
    </div>
  );
}
