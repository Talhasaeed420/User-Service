import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Call from "./call"; // import Call component

export default function Calls({ userId, darkMode }) {
  const [callHistory, setCallHistory] = useState([]);
  const [currentCallId, setCurrentCallId] = useState(null);
  const [currentTranscript, setCurrentTranscript] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCall, setShowCall] = useState(false); // Add showCall state

  // Load call history on mount
  useEffect(() => {
    if (userId) {
      const savedHistory = localStorage.getItem(`callHistory_${userId}`);
      if (savedHistory) {
        const parsedHistory = JSON.parse(savedHistory);
        setCallHistory(parsedHistory || []);
        if (parsedHistory.length > 0 && !currentCallId) {
          const lastCall = parsedHistory
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
          if (lastCall) {
            setCurrentCallId(lastCall.id);
            setCurrentTranscript(lastCall.messages || []);
          }
        }
      }
    }
  }, [userId, currentCallId]);

  // Save history when it changes
  useEffect(() => {
    if (userId && callHistory.length > 0) {
      localStorage.setItem(
        `callHistory_${userId}`,
        JSON.stringify(callHistory)
      );
    }
  }, [callHistory, userId]);

  const loadCall = (callId) => {
    const callToLoad = callHistory.find((c) => c.id === callId);
    if (callToLoad) {
      setCurrentTranscript(callToLoad.messages || []);
      setCurrentCallId(callId);
    }
    setSidebarOpen(false);
  };

  const deleteCall = (callId, e) => {
    e.stopPropagation();
    setCallHistory((prev) => prev.filter((c) => c.id !== callId));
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
              {[...callHistory]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .map((c, index) => (
                  <motion.div
                    key={c.id || `history-${index}`}
                    className={`history-item ${
                      currentCallId === c.id ? "active" : ""
                    }`}
                    onClick={() => loadCall(c.id)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="history-title">{c.title}</div>
                    <div className="history-time">{c.timestamp}</div>
                    <button
                      className="delete-chat"
                      onClick={(e) => deleteCall(c.id, e)}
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