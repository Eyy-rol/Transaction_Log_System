import React from 'react';

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.pages <= 1) return null;

  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  // Build page number array with ellipsis
  const pageNums = [];
  if (pages <= 7) {
    for (let i = 1; i <= pages; i++) pageNums.push(i);
  } else {
    pageNums.push(1);
    if (page > 3) pageNums.push('...');
    for (let i = Math.max(2, page - 1); i <= Math.min(pages - 1, page + 1); i++) {
      pageNums.push(i);
    }
    if (page < pages - 2) pageNums.push('...');
    pageNums.push(pages);
  }

  return (
    <div className="flex items-center justify-between px-1 py-2">
      <p className="text-xs text-gray-500">
        Showing <span className="font-semibold text-gray-700">{from}–{to}</span> of{' '}
        <span className="font-semibold text-gray-700">{total}</span> results
      </p>
      <div className="flex items-center gap-1">
        <PgBtn onClick={() => onPageChange(page - 1)} disabled={page === 1}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </PgBtn>
        {pageNums.map((n, i) =>
          n === '...' ? (
            <span key={`ellipsis-${i}`} className="px-2 text-gray-400 text-sm select-none">…</span>
          ) : (
            <PgBtn key={n} onClick={() => onPageChange(n)} active={n === page}>
              {n}
            </PgBtn>
          )
        )}
        <PgBtn onClick={() => onPageChange(page + 1)} disabled={page === pages}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </PgBtn>
      </div>
    </div>
  );
}

function PgBtn({ onClick, disabled, active, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`min-w-8 h-8 px-2 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center
        ${active ? 'bg-blue-600 text-white' : ''}
        ${!active && !disabled ? 'text-gray-600 hover:bg-gray-100' : ''}
        ${disabled ? 'text-gray-300 cursor-not-allowed' : ''}`}
    >
      {children}
    </button>
  );
}
