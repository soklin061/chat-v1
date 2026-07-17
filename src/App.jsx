import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { auth, googleProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from './firebase';
import { onAuthStateChanged, signInWithRedirect, getRedirectResult } from 'firebase/auth';

// Core Application Component Imports
import Auth from './components/Auth';
import MainChatDashboard from './views/MainChatDashboard';

// Global Core Layout & Authentication Route Manager
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState('login'); 
  const [authError, setAuthError] = useState('');

  // Handle Auth Redirects and State changes on mount
  useEffect(() => {
    // 1. Process Google Redirect Logins (for mobile devices)
    getRedirectResult(auth)
      .catch((error) => {
        console.error("Google Redirect Sign-In Error:", error);
        setAuthError(error.message);
      });

    // 2. Listen to normal authentication state changes
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    setAuthError('');
    try {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (isMobile) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (error) {
      console.error("Google Sign-In Error:", error);
      setAuthError(error.message);
    }
  };
  
  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
        if (username.trim() && auth.currentUser) {
          await updateProfile(auth.currentUser, { displayName: username.trim() });
          // Force reload internal instance state so onAuthStateChanged fires with updated profile data
          await auth.currentUser.reload();
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) { 
      setAuthError(err.message); 
    }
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