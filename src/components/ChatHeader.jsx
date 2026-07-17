import React from 'react';

export default function ChatHeader({ 
  activeRoom, 
  getRoomName, 
  setActiveRoomId, // 🔑 Received this from App.jsx to unlock mobile back actions
  showManageMembers, 
  setShowManageMembers 
}) {
  return (
    <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between shadow-sm z-10 flex-shrink-0">
      <div className="flex items-center gap-2 md:gap-3 min-w-0">
        
        {/* ⬅️ Back Arrow Navigation: Instantly closes the current chat on small screens */}
        <button 
          type="button"
          onClick={() => setActiveRoomId(null)} 
          className="p-1.5 text-slate-400 md:hidden hover:bg-slate-100 rounded-lg flex-shrink-0 transition-colors"
          aria-label="Back to channels list"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>

        <div className="font-semibold text-slate-950 truncate pl-1 md:pl-0">
          {getRoomName(activeRoom)}
        </div>
      </div>
      
      {/* 🔑 Safe Optional Chaining applied here to shield your runtime executions */}
      {activeRoom?.isGroup && (
        <button 
          type="button"
          onClick={() => setShowManageMembers(!showManageMembers)} 
          className={`text-xs font-semibold px-3 py-1.5 border rounded-lg flex-shrink-0 transition-all ${
            showManageMembers
              ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {showManageMembers ? 'Hide Members' : 'Manage Members'}
        </button>
      )}
    </div>
  );
}