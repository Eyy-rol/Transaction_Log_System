import React, { useState } from 'react';
import { api } from '../utils/api';
import {
  LayoutDashboard, Wrench, Package, Clock,
  BookOpen, ShieldCheck, LogOut, ChevronLeft, ChevronRight, Zap
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard',  icon: LayoutDashboard },
  { id: 'repair',    label: 'Repair Log', icon: Wrench          },
  { id: 'borrow',    label: 'Borrow Log', icon: Package         },
  { id: 'pending',   label: 'Pending',    icon: Clock           },
  { id: 'history',   label: 'History',    icon: BookOpen        },
  { id: 'audit',     label: 'Audit Log',  icon: ShieldCheck     },
];

export default function Sidebar({ activeTab, onTabChange, username, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    try {
      await api.post('/logout');
      onLogout();
    } catch {}
  };

  return (
    <aside className={`bg-gray-950 text-white flex flex-col transition-all duration-300 ${collapsed ? 'w-16' : 'w-56'} min-h-screen shrink-0`}>

      {/* Header / Logo */}
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-5 border-b border-white/5`}>
        {!collapsed && (
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-900/50 shrink-0">
              <Zap className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <p className="text-sm font-black text-white leading-tight">TxnLog</p>
              <p className="text-[9px] text-gray-500 font-bold tracking-widest uppercase">Admin Panel</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-gray-500 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors"
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed
            ? <ChevronRight className="w-4 h-4" />
            : <ChevronLeft className="w-4 h-4" />
          }
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 py-4 space-y-0.5 px-2">
        {!collapsed && (
          <p className="px-3 mb-2 text-[9px] font-black text-gray-600 tracking-[0.15em] uppercase">Menu</p>
        )}
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              title={collapsed ? label : ''}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold
                transition-all duration-150 group relative
                ${isActive
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }
                ${collapsed ? 'justify-center' : ''}`}
            >
              <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
              {!collapsed && <span className="flex-1 text-left">{label}</span>}
              {isActive && !collapsed && (
                <span className="absolute right-0 top-2 bottom-2 w-0.5 bg-white/30 rounded-l-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* User info & logout */}
      <div className="px-2 py-4 border-t border-white/5">
        {!collapsed && (
          <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
            <div className="w-7 h-7 bg-indigo-700 rounded-full flex items-center justify-center text-xs font-black text-white shrink-0">
              {username?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{username}</p>
              <p className="text-[10px] text-gray-500">Administrator</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          title="Logout"
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-gray-400
            hover:bg-white/5 hover:text-white transition-colors
            ${collapsed ? 'justify-center' : ''}`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
