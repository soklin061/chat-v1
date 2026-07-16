import React from 'react';

export default function ChatHeader({ activeRoom, getRoomName, setIsSidebarOpen, showManageMembers, setShowManageMembers }) {
  return (
    <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between shadow-sm z-10">
      <div className="flex items-center gap-3 min-w-0">
        <button onClick={() => setIsSidebarOpen(true)} className="p-1.5 text-slate-500 md:hidden hover:bg-slate-100 rounded-lg flex-shrink-0">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </button>
        <div className="font-semibold text-slate-950 truncate">{getRoomName(activeRoom)}</div>
      </div>
      
      {activeRoom.isGroup && (
        <button onClick={() => setShowManageMembers(!showManageMembers)} className="text-xs font-semibold px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 flex-shrink-0">
          {showManageMembers ? 'Hide Members' : 'Manage Members'}
        </button>
      )}
    </div>
  );
}