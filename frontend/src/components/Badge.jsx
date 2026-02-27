import React from 'react';

const CONFIG = {
  Received: { bg: 'bg-blue-100', text: 'text-blue-700' },
  Repaired: { bg: 'bg-amber-100', text: 'text-amber-700' },
  Released: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  Borrowed: { bg: 'bg-purple-100', text: 'text-purple-700' },
  Returned: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  Fixed: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  Unserviceable: { bg: 'bg-red-100', text: 'text-red-700' },
  Repair: { bg: 'bg-blue-100', text: 'text-blue-700' },
  Borrow: { bg: 'bg-purple-100', text: 'text-purple-700' },
};

export default function Badge({ label }) {
  const c = CONFIG[label] || { bg: 'bg-gray-100', text: 'text-gray-700' };
  return (
    <span className={`badge ${c.bg} ${c.text}`}>{label}</span>
  );
}
