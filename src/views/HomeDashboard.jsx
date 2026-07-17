import React from 'react';

export default function HomeDashboard({ user, rooms, unreadCounts }) {
  const totalDMs = rooms.filter(r => !r.isGroup).length;
  const totalGroups = rooms.filter(r => r.isGroup).length;
  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 bg-slate-50 relative overflow-hidden h-full">
      {/* Glow Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-400/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-violet-400/10 blur-[120px] pointer-events-none" />

      {/* Grid pattern overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />

      <div className="max-w-2xl w-full text-center space-y-8 relative z-10 animate-fade-in">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-xs font-semibold text-indigo-600 shadow-sm">
            ✨ Chat Hub Dashboard
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-800">
            Welcome back, <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">{user.displayName || user.email.split('@')[0]}</span>!
          </h1>
          <p className="text-sm md:text-base text-slate-500 max-w-md mx-auto">
            Stay connected with your team and partners. Select an existing conversation or start a new one to begin.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
          <div className="p-4 bg-white/75 backdrop-blur-md border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <div className="text-2xl font-bold text-slate-800">{totalDMs}</div>
            <div className="text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">Direct Chats</div>
          </div>
          <div className="p-4 bg-white/75 backdrop-blur-md border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all">
            <div className="text-2xl font-bold text-slate-800">{totalGroups}</div>
            <div className="text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">Group Chats</div>
          </div>
          <div className="p-4 bg-white/75 backdrop-blur-md border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all relative overflow-hidden">
            {totalUnread > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
              </span>
            )}
            <div className="text-2xl font-bold text-indigo-600">{totalUnread}</div>
            <div className="text-[10px] md:text-xs font-semibold text-slate-400 uppercase tracking-wider mt-1">Unread Msg</div>
          </div>
        </div>

        <div className="bg-white/70 backdrop-blur-md border border-slate-100 rounded-2xl p-6 text-left max-w-md mx-auto shadow-sm">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Quick Actions</h3>
          <ul className="space-y-3">
            <li className="flex items-center gap-3 text-xs md:text-sm text-slate-600 font-medium">
              <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">1</span>
              <span>Create a group chat or input email for a DM in the sidebar</span>
            </li>
            <li className="flex items-center gap-3 text-xs md:text-sm text-slate-600 font-medium">
              <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">2</span>
              <span>Enable desktop notifications to receive real-time alerts</span>
            </li>
            <li className="flex items-center gap-3 text-xs md:text-sm text-slate-600 font-medium">
              <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">3</span>
              <span>Keep your discussions organized and secure</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}