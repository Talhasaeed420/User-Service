import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Call from "./call"; // import Call component

export default function Calls({ userId, darkMode }) {
  const [callHistory, setCallHistory] = useState([]);
  const [currentCallId, setCurrentCallId] = useState(null);
  const [currentTranscript, setCurrentTranscript] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCall, setShowCall] = useState(false);

  // Auto-fetch call history every 3 seconds
  useEffect(() => {
    if (!userId) return;

    const fetchCallHistory = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_AUTH_API}/call-history/${userId}`,
        {
          method: 'GET',
          headers: {
            'ngrok-skip-browser-warning': 'true', // Bypass ngrok warning page
            'Content-Type': 'application/json',
          }}
        );
        if (!res.ok) return;
        const data = await res.json();

        // Sort by timestamp descending
        const sortedHistory = data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setCallHistory(sortedHistory);

        // Set current call if none selected
        if (!currentCallId && sortedHistory.length > 0) {
          const lastCall = sortedHistory[0];
          setCurrentCallId(lastCall.call_id);
          setCurrentTranscript(lastCall.messages || []);
        }
      } catch (err) {
        console.error("Error fetching call history:", err);
      }
    };

    // Initial fetch
    fetchCallHistory();

    // Poll every 3 seconds
    const interval = setInterval(fetchCallHistory, 3000);
    return () => clearInterval(interval);
  }, [userId, currentCallId]);

  const loadCall = (callId) => {
    const callToLoad = callHistory.find((c) => c.call_id === callId);
    if (callToLoad) {
      setCurrentTranscript(callToLoad.messages || []);
      setCurrentCallId(callId);
    }
    setSidebarOpen(false);
  };

  const deleteCall = (callId, e) => {
    e.stopPropagation();
    setCallHistory((prev) => prev.filter((c) => c.call_id !== callId));
    if (currentCallId === callId) {
      setCurrentTranscript([]);
      setCurrentCallId(null);
    }
  };

  // Render Call component if showCall is true
  if (showCall) {
    return <Call userId={userId} onClose={() => setShowCall(false)} />;
  }

  return (
    <div
      className={`chat-container ${darkMode ? "dark-mode" : "light-mode"} ${
        sidebarOpen ? "sidebar-open" : ""
      }`}
    >
      <motion.div
        className="chat-sidebar"
        initial={{ x: "-100%" }}
        animate={{ x: sidebarOpen ? 0 : "-100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <div className="sidebar-header">
          <h3>Call History</h3>
          <button onClick={() => setSidebarOpen(false)}>✕</button>
        </div>

        <div className="chat-history-list">
          {callHistory.length === 0 ? (
            <div className="empty-history">No call history yet</div>
          ) : (
            <motion.div className="history-items">
              {callHistory.map((c, index) => (
                <motion.div
                  key={c.call_id || `history-${index}`}
                  className={`history-item ${
                    currentCallId === c.call_id ? "active" : ""
                  }`}
                  onClick={() => loadCall(c.call_id)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="history-title">{c.title}</div>
                  <div className="history-time">{new Date(c.timestamp).toLocaleString()}</div>
                  <button
                    className="delete-chat"
                    onClick={(e) => deleteCall(c.call_id, e)}
                  >
                    🗑️
                  </button>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </motion.div>

      <div className="chat-main">
        <div className="chat-header">
          <button onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? "✕" : "☰"}
          </button>
          <h2>Call Transcripts</h2>
          <div className="chat-header-buttons">
            <button className="call-btn" onClick={() => setShowCall(true)}>
              📞 Call
            </button>
          </div>
        </div>

        <div className="chat-box">
          {currentTranscript.length === 0 && !currentCallId ? (
            <motion.div
              className="welcome-message"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <h3>No Call Selected</h3>
              <p>Select a call from history to view the transcript.</p>
            </motion.div>
          ) : (
            <AnimatePresence>
              {currentTranscript.map((msg, index) => (
                <motion.div
                  key={msg.id || `msg-${index}`}
                  className={`chat-message ${
                    msg.role === "user" ? "user" : msg.role === "assistant" ? "assistant" : "system"
                  }`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  {msg.content}
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}
