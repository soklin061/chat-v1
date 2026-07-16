import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { auth, db, googleProvider, signInWithPopup, signOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, doc, setDoc, query, onSnapshot, serverTimestamp, deleteDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';

// នាំចូល (Import) Components កូនៗរបស់អ្នក
import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import ChatHeader from './components/ChatHeader';
import MemberManager from './components/MemberManager';
import ChatRoom from './components/ChatRoom';

// 💡 បង្កើត Component Chat រួមមួយនៅក្នុងឯកសារនេះតែម្តង ដើម្បីកុំឱ្យពិបាកបំបែក File ច្រើន
function MainChatDashboard({ user }) {
  const [rooms, setRooms] = useState([]);
  const [activeRoomId, setActiveRoomId] = useState(null); 
  const [newRoomName, setNewRoomName] = useState('');
  const [roomType, setRoomType] = useState('group'); 
  const [targetUserEmail, setTargetUserEmail] = useState('');
  
  const [inviteEmail, setInviteEmail] = useState('');
  const [showManageMembers, setShowManageMembers] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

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

  const activeRoom = rooms.find(r => r.id === activeRoomId);
  const isAdmin = activeRoom?.createdBy === user?.uid; // ✓ សុវត្ថិភាពជាមួយ Optional Chaining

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
    return room.name;
  };

  return (
    <div className="flex h-screen bg-white font-sans text-slate-900 overflow-hidden relative">
      <Sidebar 
        user={user} logout={logout} roomType={roomType} setRoomType={setRoomType}
        newRoomName={newRoomName} setNewRoomName={setNewRoomName} targetUserEmail={targetUserEmail} setTargetUserEmail={setTargetUserEmail}
        handleCreateRoom={handleCreateRoom} rooms={rooms} activeRoomId={activeRoomId} setActiveRoomId={setActiveRoomId}
        setIsSidebarOpen={setIsSidebarOpen} isSidebarOpen={isSidebarOpen} handleDeleteRoom={handleDeleteRoom} getRoomName={getRoomName}
      />

      {isSidebarOpen && <div className="fixed inset-0 bg-black/20 z-10 md:hidden" onClick={() => setIsSidebarOpen(false)}></div>}

      <div className="flex-1 flex flex-col h-full bg-slate-50/30 overflow-hidden">
        {activeRoom ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <ChatHeader 
              activeRoom={activeRoom} getRoomName={getRoomName} setIsSidebarOpen={setIsSidebarOpen}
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
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
            <svg className="w-12 h-12 text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
            <h3 className="text-sm font-medium text-slate-600 mb-2">No Active Chat Room Selected</h3>
            <button onClick={() => setIsSidebarOpen(true)} className="px-4 py-2 bg-indigo-600 text-white md:hidden rounded-xl text-xs font-semibold shadow-sm">Open Room List</button>
          </div>
        )}
      </div>
    </div>
  );
}

// 💡 Component ធំសម្រាប់គ្រប់គ្រង Routes ទាំងមូល និងពិនិត្យការ Loading របស់ Firebase
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // បន្ថែម State សម្រាប់ផ្ទាំង Login/Register ទាក់ទងនឹង Auth
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState('login'); 
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loginWithGoogle = () => signInWithPopup(auth, googleProvider);
  
  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'signup') {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        if (username.trim()) {
          await updateProfile(userCredential.user, { displayName: username.trim() });
          setUser({ ...userCredential.user, displayName: username.trim() });
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) { setAuthError(err.message); }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-500">
        Loading application context...
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/auth" 
          element={!user ? (
            <Auth 
              authMode={authMode} setAuthMode={setAuthMode} username={username} setUsername={setUsername}
              email={email} setEmail={setEmail} password={password} setPassword={setPassword}
              authError={authError} setAuthError={setAuthError} handleEmailAuth={handleEmailAuth} loginWithGoogle={loginWithGoogle}
            />
          ) : <Navigate to="/" replace />} 
        />
        <Route 
          path="/" 
          element={user ? <MainChatDashboard user={user} /> : <Navigate to="/auth" replace />} 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}