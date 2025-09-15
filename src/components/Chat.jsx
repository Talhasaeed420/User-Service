// src/components/Chat.jsx
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Call from "./call"; // import Call component

export default function Chat({
  userId,
  darkMode,
  chat,
  setChat,
  currentChatId,
  setCurrentChatId,
  newChat,
}) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCall, setShowCall] = useState(false);

  // Load chat history on mount
  useEffect(() => {
    if (userId) {
      const savedHistory = localStorage.getItem(`chatHistory_${userId}`);
      if (savedHistory) {
        const parsedHistory = JSON.parse(savedHistory);
        setChatHistory(parsedHistory || []);
        if (parsedHistory.length > 0 && !currentChatId) {
          const lastNonEmptyChat = parsedHistory
            .filter((c) => c.messages && c.messages.length > 0)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
          if (lastNonEmptyChat) {
            setCurrentChatId(lastNonEmptyChat.id);
            setChat(lastNonEmptyChat.messages || []);
          }
        }
      }
    }
  }, [userId, setChat, setCurrentChatId]);

  // Save history when it changes
  useEffect(() => {
    if (userId && chatHistory.length > 0) {
      localStorage.setItem(
        `chatHistory_${userId}`,
        JSON.stringify(chatHistory)
      );
    }
  }, [chatHistory, userId]);

  // Keep chatHistory synced with current chat
  useEffect(() => {
    if (currentChatId && chat.length > 0) {
      setChatHistory((prev) => {
        const existingChat = prev.find((c) => c.id === currentChatId);
        if (!existingChat) {
          return [
            ...prev,
            {
              id: currentChatId,
              title: chat[0]?.content
                ? chat[0].content.slice(0, 30) +
                  (chat[0].content.length > 30 ? "..." : "")
                : "New Chat",
              messages: [...chat],
              timestamp: new Date().toISOString(),
            },
          ];
        } else {
          return prev.map((c) =>
            c.id === currentChatId
              ? {
                  ...c,
                  title:
                    c.title === "New Chat" && chat[0]?.content
                      ? chat[0].content.slice(0, 30) +
                        (chat[0].content.length > 30 ? "..." : "")
                      : c.title,
                  messages: [...chat],
                  timestamp: new Date().toISOString(),
                }
              : c
          );
        }
      });
    }
  }, [chat, currentChatId]);

  const loadChat = (chatId) => {
    const chatToLoad = chatHistory.find((c) => c.id === chatId);
    if (chatToLoad) {
      setChat(chatToLoad.messages || []);
      setCurrentChatId(chatId);
    }
    setSidebarOpen(false);
  };

  const deleteChat = (chatId, e) => {
    e.stopPropagation();
    setChatHistory((prev) => prev.filter((c) => c.id !== chatId));
    if (currentChatId === chatId) {
      setChat([]);
      setCurrentChatId(null);
    }
  };

  const sendMessage = async () => {
    if (!userId || !message.trim()) return;

    if (!currentChatId) {
      const newChatId = `${Date.now()}-${Math.random()}`;
      const newChatSession = {
        id: newChatId,
        title: "New Chat",
        messages: [],
        timestamp: new Date().toISOString(),
      };

      setChatHistory((prev) => [...prev, newChatSession]);
      setCurrentChatId(newChatId);
      setChat([]);
    }

    const userMsg = {
      id: `${Date.now()}-${Math.random()}`,
      role: "user",
      content: message,
    };
    setChat((prev) => [...prev, userMsg]);
    setMessage("");

    const typingMsg = {
      id: `${Date.now()}-${Math.random()}`,
      role: "assistant",
      content: "__typing__",
    };
    setChat((prev) => [...prev, typingMsg]);

    setLoading(true);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_CHAT_API}/chat?user_id=${userId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: userMsg.content }),
        }
      );

      const data = await res.json();
      setChat((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          id: `${Date.now()}-${Math.random()}`,
          role: "assistant",
          content: data.reply,
        };
        return updated;
      });
    } catch (err) {
      console.error("Error:", err);
      alert("Failed to send message");
      setChat((prev) => prev.slice(0, -1));
    }
    setLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !loading) {
      sendMessage();
    }
  };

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
          <h3>Chat History</h3>
          <button onClick={() => setSidebarOpen(false)}>✕</button>
        </div>

        <button className="new-chat-btn" onClick={newChat}>
          + New Chat
        </button>

        <div className="chat-history-list">
          {chatHistory.length === 0 ? (
            <div className="empty-history">No chat history yet</div>
          ) : (
            <motion.div className="history-items">
              {[...chatHistory]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .map((c, index) => (
                  <motion.div
                    key={c.id || `history-${index}`}
                    className={`history-item ${
                      currentChatId === c.id ? "active" : ""
                    }`}
                    onClick={() => loadChat(c.id)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="history-title">{c.title}</div>
                    <div className="history-time">{c.timestamp}</div>
                    <button
                      className="delete-chat"
                      onClick={(e) => deleteChat(c.id, e)}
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
          <h2>Clinic Assistant</h2>
          <div className="chat-header-buttons">
            <button className="call-btn" onClick={() => setShowCall(true)}>
              📞 Call
            </button>
            <button onClick={newChat}>+ New Chat</button>
          </div>
        </div>

        <div className="chat-box">
          {chat.length === 0 && !currentChatId ? (
            <motion.div
              className="welcome-message"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <h3>Welcome!</h3>
              <p>Start a new conversation or load one from history.</p>
            </motion.div>
          ) : (
            <AnimatePresence>
              {chat.map((msg, index) => (
                <motion.div
                  key={msg.id || `msg-${index}`}
                  className={`chat-message ${
                    msg.role === "user" ? "user" : "assistant"
                  }`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  {msg.content === "__typing__" ? (
                    <span className="typing-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </span>
                  ) : (
                    msg.content
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        <div className="chat-input">
          <input
            type="text"
            placeholder="Type a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={loading}
          />
          <button onClick={sendMessage} disabled={loading}>
            {loading ? "⏳" : "➤"}
          </button>
        </div>
      </div>
    </div>
  );
}