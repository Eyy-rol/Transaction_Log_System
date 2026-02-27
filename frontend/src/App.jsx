import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RepairLog from './pages/RepairLog';
import BorrowLog from './pages/BorrowLog';
import Pending from './pages/Pending';
import History from './pages/History';
import AuditLog from './pages/AuditLog';
import Sidebar from './components/Sidebar';
import Toast, { useToast } from './components/Toast';
import { api } from './utils/api';

export default function App() {
  const [auth, setAuth] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dataVersion, setDataVersion] = useState(0);
  const { toasts, addToast, removeToast } = useToast();

  useEffect(() => {
    api.get('/me')
      .then(data => setAuth(data))
      .catch(() => setAuth(false));
  }, []);

  const handleLogin  = (username) => setAuth({ username });
  const handleLogout = () => setAuth(false);
  const handleDataChange = () => setDataVersion(v => v + 1);

  if (auth === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (auth === false) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <Toast toasts={toasts} removeToast={removeToast} />
      </>
    );
  }

  const tabProps = { addToast, onDataChange: handleDataChange, key: `${activeTab}-${dataVersion}` };

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        username={auth.username}
        onLogout={handleLogout}
      />
      <main className="flex-1 overflow-auto">
        <div className="max-w-7xl mx-auto p-6 lg:p-8">
          {activeTab === 'dashboard' && (
            <Dashboard
              key={`dashboard-${dataVersion}`}
              username={auth.username}
              onTabChange={setActiveTab}
            />
          )}
          {activeTab === 'repair'   && <RepairLog {...tabProps} />}
          {activeTab === 'borrow'   && <BorrowLog {...tabProps} />}
          {activeTab === 'pending'  && <Pending   {...tabProps} onTabChange={setActiveTab} />}
          {activeTab === 'history'  && <History   {...tabProps} />}
          {activeTab === 'audit'    && <AuditLog  key={`audit-${dataVersion}`} />}
        </div>
      </main>
      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
