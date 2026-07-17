import React, { useState, useEffect, useRef } from 'react';
import { db, auth, signOut } from '../firebase'; 
import { collection, addDoc, doc, setDoc, query, onSnapshot, serverTimestamp, deleteDoc, updateDoc, arrayUnion, arrayRemove, orderBy, limit } from 'firebase/firestore';

// Component Imports
import Sidebar from '../components/Sidebar';
import ChatHeader from '../components/ChatHeader';
import MemberManager from '../components/MemberManager';
import ChatRoom from '../components/ChatRoom';
import HomeDashboard from './HomeDashboard';

// Audio notification chime using native Web Audio API
const playNotificationSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    
    // Low tone (D5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    // High tone (A5)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880.00, now + 0.08);
    gain2.gain.setValueAtTime(0.15, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.08);
    osc2.stop(now + 0.3);
  } catch (error) {
    console.error("Audio playback failed:", error);
  }
};

export default function MainChatDashboard({ user }) {
  const [rooms, setRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null); 
  const [newRoomName, setNewRoomName] = useState('');
  const [roomType, setRoomType] = useState('group'); 
  const [targetUserEmail, setTargetUserEmail] = useState('');
  
  const [inviteEmail, setInviteEmail] = useState('');
  const [showManageMembers, setShowManageMembers] = useState(false);

  // States & Refs for notifications
  const [notificationPermission, setNotificationPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [unreadCounts, setUnreadCounts] = useState({});
  const activeRoomIdRef = useRef(activeRoomId);
  const appLoadTimeRef = useRef(Date.now());
  const processedMessageIdsRef = useRef(new Set());
  const [toast, setToast] = useState(null);

  // Auto-dismiss toast notification after 4 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      const timer = setTimeout(() => {
        Notification.requestPermission().then(permission => {
          setNotificationPermission(permission);
        }).catch(err => console.error(err));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    activeRoomIdRef.current = activeRoomId;
    if (activeRoomId) {
      setUnreadCounts(prev => {
        if (!prev[activeRoomId]) return prev;
        const next = { ...prev };
        delete next[activeRoomId];
        return next;
      });
    }
  }, [activeRoomId]);

  const requestNotificationPermission = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === 'granted') {
        new Notification("Notifications Enabled!", {
          body: "You will now receive alerts for new messages.",
          icon: '/favicon.ico'
        });
        playNotificationSound();
      }
    } catch (error) {
      console.error("Error requesting notification permission:", error);
    }
  };

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'rooms'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const roomList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const activeRooms = roomList.filter(room => {
        const userEmailClean = user.email?.toLowerCase();
        if (!userEmailClean) return false;

        if (room.isGroup) {
          return room.createdBy === user.uid || room.members?.includes(userEmailClean);
        }
        if (!room.isGroup && !room.id.includes(userEmailClean)) return false;
        if (room.deletedBy?.includes(userEmailClean)) return false;
        return true;
      });
      setRooms(activeRooms);
    });
    return () => unsubscribe();
  }, [user]);

  // Listen to new messages across streams
  useEffect(() => {
    if (!user || rooms.length === 0) return;

    const unsubscribes = [];

    rooms.forEach(room => {
      const messagesQuery = query(
        collection(db, 'rooms', room.id, 'messages'),
        orderBy('createdAt', 'desc'),
        limit(1)
      );

      const unsub = onSnapshot(messagesQuery, (snapshot) => {
        if (snapshot.empty) return;
        const msg = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };

        // Mark historical messages as processed and ignore them
        const msgTime = msg.createdAt ? msg.createdAt.toMillis() : Date.now();
        if (msgTime < appLoadTimeRef.current) {
          processedMessageIdsRef.current.add(msg.id);
          return;
        }

        // Ignore if we've already processed this message
        if (processedMessageIdsRef.current.has(msg.id)) return;
        processedMessageIdsRef.current.add(msg.id);

        // Ignore messages sent by ourselves
        if (msg.senderId === user.uid) return;

        const isTabBackground = document.hidden;
        const isDifferentRoom = activeRoomIdRef.current !== room.id;

        if (isTabBackground || isDifferentRoom) {
          playNotificationSound();

          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            const partnerEmail = room.id.includes('_') 
              ? room.id.split('_').find(e => e !== user.email.toLowerCase())
              : '';
            const roomTitle = room.isGroup 
              ? `Group: ${room.name}`
              : `Message from ${partnerEmail || msg.senderName || msg.senderEmail || 'User'}`;

            const notification = new Notification(roomTitle, {
              body: msg.text,
              icon: '/favicon.ico',
              tag: room.id,
              renotify: true
            });

            notification.onclick = () => {
              window.focus();
              setActiveRoomId(room.id);
            };
          }

          if (isDifferentRoom) {
            setUnreadCounts(prev => ({
              ...prev,
              [room.id]: (prev[room.id] || 0) + 1
            }));

            // Trigger in-app toast alert
            const partnerEmail = room.id.includes('_') 
              ? room.id.split('_').find(e => e !== user.email.toLowerCase())
              : '';
            const toastTitle = room.isGroup 
              ? `Group: ${room.name}`
              : `Message from ${partnerEmail || msg.senderName || msg.senderEmail || 'User'}`;
            
            setToast({
              id: msg.id,
              title: toastTitle,
              body: msg.text,
              roomId: room.id
            });
          }
        }
      });

      unsubscribes.push(unsub);
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [rooms, user]);

  const activeRoom = rooms.find(r => r.id === activeRoomId);
  const isAdmin = activeRoom?.createdBy === user?.uid; 

  const logout = () => { signOut(auth); setActiveRoomId(null); };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (roomType === 'group' && !newRoomName.trim()) return;
    if (roomType === 'private' && !targetUserEmail.trim()) return;

    try {
      const currentEmail = user.email.toLowerCase();
      if (roomType === 'group') {
        await addDoc(collection(db, 'rooms'), {
          name: newRoomName.trim(),
          isGroup: true,
          createdBy: user.uid,
          adminEmail: currentEmail, 
          createdAt: serverTimestamp(),
          members: [currentEmail]
        });
        setNewRoomName('');
      } else {
        const partnerEmail = targetUserEmail.trim().toLowerCase();
        if (currentEmail === partnerEmail) return alert("You cannot start a DM with yourself!");
        const sharedRoomId = [currentEmail, partnerEmail].sort().join("_"); 
        await setDoc(doc(db, 'rooms', sharedRoomId), {
          name: `DM: ${partnerEmail}`, 
          isGroup: false,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          deletedBy: [],
          deletedAt: {}
        });
        setTargetUserEmail('');
      }
    } catch (error) { console.error("Error creating room: ", error); }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    const cleanEmail = inviteEmail.trim().toLowerCase();
    if (!cleanEmail || !activeRoom) return;
    if (activeRoom.members?.includes(cleanEmail)) return alert("This user is already a member!");

    try {
      await updateDoc(doc(db, 'rooms', activeRoom.id), { members: arrayUnion(cleanEmail) });
      setInviteEmail('');
      alert("Member added successfully!");
    } catch (error) { console.error("Error inviting: ", error); }
  };

  const handleRemoveMember = async (memberEmail) => {
    if (memberEmail === activeRoom.adminEmail) return alert("You cannot remove the admin!");
    if (window.confirm(`Remove ${memberEmail}?`)) {
      try {
        await updateDoc(doc(db, 'rooms', activeRoom.id), { members: arrayRemove(memberEmail) });
      } catch (error) { console.error("Error removing: ", error); }
    }
  };

  const handleDeleteRoom = async (roomId, e) => {
    e.stopPropagation();
    const roomToDelete = rooms.find(r => r.id === roomId);
    if (!roomToDelete) return;
    if (roomToDelete.isGroup && roomToDelete.createdBy !== user.uid) return alert("Only admin can delete group!");

    if (window.confirm("Delete this room?")) {
      try {
        if (!roomToDelete.isGroup) {
          await updateDoc(doc(db, 'rooms', roomId), {
            deletedBy: arrayUnion(user.email.toLowerCase()),
            [`deletedAt.${user.uid}`]: serverTimestamp()
          });
        } else { await deleteDoc(doc(db, 'rooms', roomId)); }
        if (activeRoomId === roomId) setActiveRoomId(null);
      } catch (error) { console.error("Error deleting: ", error); }
    }
  };

  const getRoomName = (room) => {
    if (!room || !user) return '';
    if (!room.isGroup && room.id.includes('_')) {
      return `DM: ${room.id.split('_').find(e => e !== user.email.toLowerCase())}`;
    }
    return room.name || 'Unnamed Room';
  };

  return (
    <div className="flex h-screen bg-white font-sans text-slate-900 overflow-hidden relative">
      {/* 🧭 Sidebar Structural Frame */}
      <Sidebar 
        user={user} logout={logout} roomType={roomType} setRoomType={setRoomType}
        newRoomName={newRoomName} setNewRoomName={setNewRoomName} targetUserEmail={targetUserEmail} setTargetUserEmail={setTargetUserEmail}
        handleCreateRoom={handleCreateRoom} rooms={rooms} activeRoomId={activeRoomId} setActiveRoomId={setActiveRoomId}
        handleDeleteRoom={handleDeleteRoom} getRoomName={getRoomName}
        unreadCounts={unreadCounts}
        notificationPermission={notificationPermission}
        requestNotificationPermission={requestNotificationPermission}
      />

      {/* 💬 Active Message Box or Home Matrix Stats Wrapper */}
      <div className={`flex-1 flex flex-col h-full bg-slate-50/30 overflow-hidden ${activeRoomId ? 'flex w-full' : 'hidden md:flex'}`}>
        {activeRoom ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <ChatHeader 
              activeRoom={activeRoom} getRoomName={getRoomName} setActiveRoomId={setActiveRoomId}
              showManageMembers={showManageMembers} setShowManageMembers={setShowManageMembers}
            />
            <div className="flex-1 flex relative overflow-hidden">
              <ChatRoom room={{ ...activeRoom, name: getRoomName(activeRoom) }} currentUser={user} />
              {activeRoom.isGroup && showManageMembers && (
                <MemberManager 
                  activeRoom={activeRoom} isAdmin={isAdmin} inviteEmail={inviteEmail}
                  setInviteEmail={setInviteEmail} handleInviteMember={handleInviteMember} handleRemoveMember={handleRemoveMember}
                />
              )}
            </div>
          </div>
        ) : (
          <HomeDashboard user={user} rooms={rooms} unreadCounts={unreadCounts} />
        )}
      </div>

      {/* 🍞 In-App Floating Toast Notification */}
      {toast && (
        <div 
          onClick={() => {
            setActiveRoomId(toast.roomId);
            setToast(null);
          }}
          className="fixed top-4 left-4 right-4 md:left-auto md:right-4 md:w-96 z-50 bg-white/85 backdrop-blur-md border border-slate-200/60 p-4 rounded-2xl shadow-xl flex items-start gap-3 cursor-pointer hover:bg-slate-50 transition-all transform animate-slide-in-down"
        >
          {/* Icon */}
          <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600 flex-shrink-0 animate-swing-once">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </div>
          {/* Content */}
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-slate-800 truncate">{toast.title}</h4>
            <p className="text-xs text-slate-500 truncate mt-0.5">{toast.body}</p>
          </div>
          {/* Close Button */}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setToast(null);
            }}
            className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}