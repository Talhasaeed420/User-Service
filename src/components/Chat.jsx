import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { v4 as uuidv4 } from "uuid"; // 🔹 for unique historyId
import Call from "./call";

export default function Chat({
  userId,
  darkMode,
  chat,
  setChat,
  currentChatId,
  setCurrentChatId,
}) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCall, setShowCall] = useState(false);
  const [currentHistoryId, setCurrentHistoryId] = useState(null); // 🔹 now consistent

  useEffect(() => {
    if (userId) {
      const fetchHistory = async () => {
        try {
          const token = localStorage.getItem("token");
          if (!token) {
            console.error("No token found in localStorage");
            return;
          }
          const apiUrl = `${import.meta.env.VITE_AUTH_API}/chat-history/${userId}`;
          const response = await fetch(apiUrl, {
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
              "ngrok-skip-browser-warning": "true", // 🔹 Bypass ngrok warning
            },
          });
          if (!response.ok) {
            const text = await response.text(); // 🔹 Log raw response for debugging
            console.log("Fetch history response status:", response.status, "Response body:", text);
            throw new Error("Failed to fetch chat history");
          }

          const history = await response.json();
          setChatHistory(history || []);

          if (history.length > 0 && !currentHistoryId) {
            const last = history
              .filter((c) => c.messages?.length > 0)
              .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];
            if (last) {
              setCurrentHistoryId(last.history_id);
              setChat(last.messages || []);
            }
          }
        } catch (err) {
          console.error("Error fetching chat history:", err.message);
        }
      };
      fetchHistory();
    }
  }, [userId, setChat, currentHistoryId]);

  const loadChat = (historyId) => {
    const chatToLoad = chatHistory.find((c) => c.history_id === historyId);
    if (chatToLoad) {
      setChat(chatToLoad.messages || []);
      setCurrentHistoryId(historyId);
    }
    setSidebarOpen(false);
  };

  const deleteChat = async (historyId, e) => {
    e.stopPropagation();
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `${import.meta.env.VITE_AUTH_API}/chat-history/${historyId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true", // 🔹 Bypass ngrok warning
          },
        }
      );
      if (!response.ok) {
        const text = await response.text(); // 🔹 Log raw response for debugging
        console.log("Delete chat response status:", response.status, "Response body:", text);
        throw new Error("Failed to delete chat");
      }
      setChatHistory((prev) =>
        prev.filter((c) => c.history_id !== historyId)
      );
      if (currentHistoryId === historyId) {
        setChat([]);
        setCurrentHistoryId(null);
      }
    } catch (err) {
      console.error("Error deleting chat:", err);
    }
  };

  const sendMessage = async () => {
    if (!userId || !message.trim()) return;

    // If starting a new chat, create new historyId
    let historyId = currentHistoryId;
    if (!historyId) {
      historyId = uuidv4();
      setCurrentHistoryId(historyId);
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
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No token found");

      const apiUrl = `${import.meta.env.VITE_AUTH_API}/chat?user_id=${userId}`;
      const payload = {
        message: userMsg.content,
        email: localStorage.getItem("user_email"),
        chatId: currentChatId, // 🔹 VAPI conversation
        historyId, // 🔹 User conversation
      };

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true", // 🔹 Bypass ngrok warning
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text(); // 🔹 Log raw response for debugging
        console.log("Send message response status:", res.status, "Response body:", text);
        throw new Error("Failed to send message");
      }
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

      // Update history
      setChatHistory((prev) => {
        const existing = prev.find((c) => c.history_id === historyId);
        const email =
          localStorage.getItem("user_email") || "unknown@example.com";
        const name =
          localStorage.getItem("user_name") || email.split("@")[0];

        if (!existing) {
          return [
            ...prev,
            {
              history_id: historyId,
              title:
                userMsg.content.slice(0, 30) +
                (userMsg.content.length > 30 ? "..." : ""),
              user_id: userId,
              email,
              name,
              messages: [
                userMsg,
                {
                  id: `${Date.now()}-${Math.random()}`,
                  role: "assistant",
                  content: data.reply,
                },
              ],
              timestamp: new Date().toISOString(),
            },
          ];
        }

        return prev.map((c) =>
          c.history_id === historyId
            ? {
                ...c,
                title:
                  c.title === "New Chat"
                    ? userMsg.content.slice(0, 30) +
                      (userMsg.content.length > 30 ? "..." : "")
                    : c.title,
                messages: [
                  ...c.messages,
                  userMsg,
                  {
                    id: `${Date.now()}-${Math.random()}`,
                    role: "assistant",
                    content: data.reply,
                  },
                ],
                timestamp: new Date().toISOString(),
              }
            : c
        );
      });

      setCurrentChatId(data.chatId); // still track VAPI chatId
    } catch (err) {
      console.error("Error sending message:", err.message);
      setChat((prev) => prev.slice(0, -1));
    }
    setLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !loading) sendMessage();
  };

  // 🔹 New chat button handler
  const handleNewChat = () => {
    const newHistoryId = uuidv4(); // unique new history
    setCurrentChatId(null); // reset VAPI chat
    setCurrentHistoryId(newHistoryId);
    setChat([]);

    // optimistic entry so it shows in sidebar immediately
    const email = localStorage.getItem("user_email") || "unknown@example.com";
    const name = localStorage.getItem("user_name") || email.split("@")[0];

    setChatHistory((prev) => [
      {
        history_id: newHistoryId,
        title: "New Chat",
        user_id: userId,
        email,
        name,
        messages: [],
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  if (showCall) {
    return (
      <Call
        userId={userId}
        userEmail={localStorage.getItem("user_email")}
        userName={localStorage.getItem("user_name")}
        onClose={() => setShowCall(false)}
      />
    );
  }

  return (
    <div
      className={`chat-container ${
        darkMode ? "dark-mode" : "light-mode"
      } ${sidebarOpen ? "sidebar-open" : ""}`}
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
        <button className="new-chat-btn" onClick={handleNewChat}>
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
                    key={c.history_id || `history-${index}`}
                    className={`history-item ${
                      currentHistoryId === c.history_id ? "active" : ""
                    }`}
                    onClick={() => loadChat(c.history_id)}
                  >
                    <div className="history-title">{c.title}</div>
                    <div className="history-time">
                      {new Date(c.timestamp).toLocaleString()}
                    </div>
                    <button
                      className="delete-chat"
                      onClick={(e) => deleteChat(c.history_id, e)}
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
        </div>
        <div className="chat-box">
          {chat.length === 0 && !currentHistoryId ? (
            <motion.div className="welcome-message">
              <h3>Welcome!</h3>
              <p>Start a new conversation or load one from history.</p>
            </motion.div>
          ) : (
            <AnimatePresence>
              {chat.map((msg, index) => (
                <motion.div
                  key={msg.id || `msg-${index}`}
                  className={`chat-message ${msg.role}`}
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