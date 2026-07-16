import React from 'react';

export default function Sidebar({ 
  user, logout, roomType, setRoomType, newRoomName, setNewRoomName, 
  targetUserEmail, setTargetUserEmail, handleCreateRoom, rooms, 
  activeRoomId, setActiveRoomId, setIsSidebarOpen, isSidebarOpen, handleDeleteRoom, getRoomName 
}) {
  return (
    <div className={`w-80 border-r border-slate-200 flex flex-col bg-slate-50/50 absolute z-20 h-full transition-transform duration-300 left-0 top-0 md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-white">
        <div className="font-semibold text-slate-800 truncate max-w-[180px]">{user.displayName || user.email}</div>
        <button onClick={logout} className="text-sm font-medium text-slate-500 hover:text-slate-800">Logout</button>
      </div>

      <form onSubmit={handleCreateRoom} className="p-4 border-b border-slate-200 bg-white space-y-3">
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button type="button" onClick={() => setRoomType('group')} className={`flex-1 py-1.5 text-xs font-semibold rounded-md ${roomType === 'group' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Group</button>
          <button type="button" onClick={() => setRoomType('private')} className={`flex-1 py-1.5 text-xs font-semibold rounded-md ${roomType === 'private' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Private DM</button>
        </div>
        <input 
          type={roomType === 'group' ? 'text' : 'email'} 
          placeholder={roomType === 'group' ? 'Group Name...' : 'User Email...'} 
          value={roomType === 'group' ? newRoomName : targetUserEmail} 
          onChange={e => roomType === 'group' ? setNewRoomName(e.target.value) : setTargetUserEmail(e.target.value)} 
          className="w-full text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none" 
          required
        />
        <button type="submit" className="w-full text-sm font-medium bg-gradient-to-r from-indigo-600 to-indigo-700 text-white py-2 rounded-lg shadow-sm">Create Room</button>
      </form>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {rooms.map(room => {
          const isActive = activeRoomId === room.id;
          const isRoomAdmin = room.createdBy === user.uid;
          return (
            <div 
              key={room.id} 
              onClick={() => { setActiveRoomId(room.id); setIsSidebarOpen(false); }} 
              className={`flex justify-between items-center p-3 rounded-xl cursor-pointer transition-all group ${isActive ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md' : 'hover:bg-slate-100'}`}
            >
              <div className="flex-1 min-w-0 pr-2">
                <div className="text-sm font-medium truncate">{getRoomName(room)}</div>
                <div className={`text-xs mt-0.5 ${isActive ? 'text-white/80' : 'text-slate-400'}`}>{room.isGroup ? 'Group Chat' : 'Direct Message'}</div>
              </div>
              {(!room.isGroup || isRoomAdmin) && (
                <button onClick={(e) => handleDeleteRoom(room.id, e)} className={`p-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity ${isActive ? 'text-white hover:bg-white/20' : 'text-slate-400 hover:text-rose-500'}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}