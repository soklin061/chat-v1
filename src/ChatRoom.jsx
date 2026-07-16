import React, { useState, useEffect, useRef } from 'react';
import { db } from './firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, deleteDoc, doc, updateDoc } from 'firebase/firestore';

export default function ChatRoom({ room, currentUser }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const dummySpace = useRef();

  useEffect(() => {
    const messagesRef = collection(db, 'rooms', room.id, 'messages');
    const q = query(messagesRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let msgList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      const userDeletedAt = room.deletedAt?.[currentUser.uid];
      if (userDeletedAt) {
        msgList = msgList.filter(msg => {
          if (!msg.createdAt) return true; // Pending local message
          return msg.createdAt.toMillis() > userDeletedAt.toMillis();
        });
      }

      setMessages(msgList);
      setTimeout(() => dummySpace.current?.scrollIntoView({ behavior: 'smooth' }), 30);
    });

    return () => unsubscribe();
  }, [room.id, room.deletedAt, currentUser.uid]);

  const handleDeleteMessage = async (messageId) => {
    if (window.confirm("Are you sure you want to delete this message?")) {
      try {
        await deleteDoc(doc(db, 'rooms', room.id, 'messages', messageId));
      } catch (error) {
        console.error("Error deleting message: ", error);
      }
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    const messageText = newMessage.trim();
    if (!messageText) return;

    setNewMessage('');

    try {
      await addDoc(collection(db, 'rooms', room.id, 'messages'), {
        text: messageText,
        senderId: currentUser.uid,
        senderName: currentUser.displayName,
        createdAt: serverTimestamp(),
      });
      
      // If this is a private chat, un-delete it for the other user when a new message is sent
      if (!room.isGroup) {
        await updateDoc(doc(db, 'rooms', room.id), {
          deletedBy: []
        });
      }
    } catch (error) {
      console.error("Error sending message: ", error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/40">
      {/* Top Header */}
      <div className="px-6 py-4 bg-white border-b border-slate-200 shadow-sm flex items-center justify-between">
        <div className="font-semibold text-slate-950 tracking-tight">{room.name}</div>
      </div>
      
      {/* Messages Thread Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 flex flex-col">
        {messages.map((msg) => {
          const isMe = msg.senderId === currentUser.uid;
          return (
            <div key={msg.id} className={`flex flex-col max-w-[70%] ${isMe ? 'self-end items-end' : 'self-start items-start'}`}>
              <div className="text-xs text-slate-400 mb-1 px-1">{msg.senderName}</div>
              <div className={`flex items-center gap-2 group ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`px-4 py-2.5 text-sm rounded-2xl shadow-sm break-words transition-all duration-200 ${
                  isMe 
                    ? 'bg-gradient-to-r from-primary to-primary-dark text-white rounded-tr-none shadow-md' 
                    : 'bg-white text-slate-800 border border-slate-200/60 rounded-tl-none'
                }`}>
                  {msg.text}
                </div>
                {isMe && (
                  <button 
                    onClick={() => handleDeleteMessage(msg.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity rounded-full hover:bg-slate-100"
                    title="Delete Message"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                  </button>
                )}
              </div>
            </div>
          );
        })}
        <div ref={dummySpace} />
      </div>

      {/* Input Action Form */}
      <form onSubmit={sendMessage} className="p-4 bg-white border-t border-slate-200 flex gap-3 items-center shadow-md">
        <input 
          type="text" 
          placeholder="Write a message..." 
          value={newMessage} 
          onChange={e => setNewMessage(e.target.value)} 
          className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-slate-400 focus:bg-white transition-all" 
        />
        <button 
          type="submit" 
          className="bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 active:scale-95 transition-all shadow-md"
        >
          Send
        </button>
      </form>
    </div>
  );
}