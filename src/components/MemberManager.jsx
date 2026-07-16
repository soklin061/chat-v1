import React from 'react';

export default function MemberManager({ 
  activeRoom, isAdmin, inviteEmail, setInviteEmail, handleInviteMember, handleRemoveMember 
}) {
  return (
    <div className="w-72 border-l border-slate-200 bg-white absolute right-0 top-0 h-full z-10 shadow-xl p-4 overflow-y-auto flex flex-col animate-in slide-in-from-right duration-200">
      <h4 className="font-bold text-sm text-slate-800 mb-3">Group Members</h4>
      
      {isAdmin ? (
        <form onSubmit={handleInviteMember} className="mb-4 space-y-2">
          <input type="email" placeholder="Invite by email..." value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} className="w-full text-xs px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-600 focus:bg-white" required />
          <button type="submit" className="w-full text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg transition-colors">Add Member</button>
        </form>
      ) : (
        <div className="text-xs bg-amber-50 text-amber-700 p-2.5 rounded-lg mb-4">View Only: Only the group admin can manage members.</div>
      )}

      <div className="space-y-1.5 flex-1 overflow-y-auto">
        {activeRoom.members?.map(member => (
          <div key={member} className="flex justify-between items-center bg-slate-50 p-2 rounded-lg text-xs group/item">
            <span className="truncate pr-2 text-slate-700" title={member}>
              {member} 
              {member === activeRoom.adminEmail && <span className="text-[9px] text-indigo-600 font-bold bg-indigo-50 px-1 py-0.5 rounded ml-1">Admin</span>}
            </span>
            {isAdmin && member !== activeRoom.adminEmail && (
              <button onClick={() => handleRemoveMember(member)} className="text-rose-500 font-semibold hover:text-rose-700 opacity-80 group-hover/item:opacity-100">Remove</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}