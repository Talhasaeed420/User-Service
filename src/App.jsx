import React, { useState, useEffect } from "react";
import Auth from "./components/Auth";
import Chat from "./components/Chat";
import Profile from "./components/Profile";
import Dashboard from "./components/Dashboard";
import Calls from "./components/Calls"; 
import "./App.css";

function App() {
  const [userId, setUserId] = useState(null);
  const [userEmail, setUserEmail] = useState("");
  const [userName, setUserName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [activeSection, setActiveSection] = useState("dashboard");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [chat, setChat] = useState([]);

  useEffect(() => {
    const savedId = localStorage.getItem("user_id");
    const savedDarkMode = localStorage.getItem("darkMode") === "true";

    if (savedId) {
      setUserId(savedId);

      // load profile
      const savedProfile = localStorage.getItem(`profile_${savedId}`);
      if (savedProfile) {
        const { name, email, avatar } = JSON.parse(savedProfile);
        setUserName(name || "");
        setUserEmail(email || "");
        setAvatar(avatar || "");
      }

      // load chat history
      const savedHistory = localStorage.getItem(`chatHistory_${savedId}`);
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

    setDarkMode(savedDarkMode);
  }, [currentChatId]);

  // Save profile changes
  useEffect(() => {
    if (userId && (userName || userEmail || avatar)) {
      localStorage.setItem(
        `profile_${userId}`,
        JSON.stringify({ name: userName, email: userEmail, avatar })
      );
    }
  }, [userName, userEmail, avatar, userId]);

  // Save chat history
  useEffect(() => {
    if (userId && chatHistory.length > 0) {
      localStorage.setItem(`chatHistory_${userId}`, JSON.stringify(chatHistory));
    }
  }, [chatHistory, userId]);

  const handleLogout = () => {
    localStorage.removeItem("user_id");
    setUserId(null);
    setUserEmail("");
    setUserName("");
    setAvatar("");
    setMobileSidebarOpen(false);
    setChatHistory([]);
    setChat([]);
    setCurrentChatId(null);
  };

  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem("darkMode", newDarkMode.toString());
  };

  const updateUserProfile = (name, email, avatar) => {
    setUserName(name || "");
    setUserEmail(email || "");
    setAvatar(avatar || "");
  };

  const newChat = () => {
    setChatHistory((prev) => prev.filter((c) => c.messages && c.messages.length > 0));
    const newChatId = Date.now();
    const newChatSession = {
      id: newChatId,
      title: "New Chat",
      messages: [],
      timestamp: new Date().toLocaleString(),
    };
    setChatHistory((prev) => [...prev, newChatSession]);
    setChat([]);
    setCurrentChatId(newChatId);
  };

  return (
    <div className={`app ${darkMode ? "dark-mode" : "light-mode"}`}>
      {!userId ? (
        <Auth
          setUserId={setUserId}
          setUserEmail={setUserEmail}
          setUserName={setUserName}
          setAvatar={setAvatar}
          darkMode={darkMode}
        />
      ) : (
        <div className={`dashboard ${mobileSidebarOpen ? "sidebar-open" : ""}`}>
          <aside className="app-sidebar">
            <div className="sidebar-header">
              <div className="sidebar-header-content">
                <h2>Medi Chat</h2>
                <button onClick={toggleDarkMode} aria-label="Toggle dark mode">
                  {darkMode ? "☀️" : "🌙"}
                </button>
              </div>
              <button className="mobile-close-btn" onClick={() => setMobileSidebarOpen(false)}>
                ✕
              </button>
            </div>

            <div className="sidebar-user">
              <div className="user-avatar">
                {avatar ? (
                  <img src={avatar} alt="Profile" />
                ) : (
                  <div className="avatar-placeholder">
                    {userName ? userName.charAt(0).toUpperCase() : userEmail ? userEmail.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
              </div>
              <div className="user-info">
                <div className="user-name">{userName || userEmail || "User"}</div>
                <div className="user-email">{userEmail || ""}</div>
              </div>
            </div>

            <nav className="sidebar-nav">
              <button
                className={`nav-item ${activeSection === "dashboard" ? "active" : ""}`}
                onClick={() => {
                  setActiveSection("dashboard");
                  setMobileSidebarOpen(false);
                }}
              >
                📊 Dashboard
              </button>
              <button
                className={`nav-item ${activeSection === "chat" ? "active" : ""}`}
                onClick={() => {
                  setActiveSection("chat");
                  setMobileSidebarOpen(false);
                  if (chatHistory.length === 0 && !currentChatId) newChat();
                }}
              >
                💬 Chat
              </button>
              <button
                className={`nav-item ${activeSection === "calls" ? "active" : ""}`}
                onClick={() => {
                  setActiveSection("calls");
                  setMobileSidebarOpen(false);
                }}
              >
                📞 Call History
              </button>
            </nav>

            <div className="sidebar-footer">
              <button
                className={`nav-item ${activeSection === "profile" ? "active" : ""}`}
                onClick={() => {
                  setActiveSection("profile");
                  setMobileSidebarOpen(false);
                }}
              >
                👤 Profile
              </button>
              <button className="logout-btn" onClick={handleLogout}>
                🚪 Logout
              </button>
            </div>
          </aside>

          <main className="app-main">
            <div className="mobile-header">
              <button className="mobile-menu-toggle" onClick={() => setMobileSidebarOpen(true)}>
                ☰
              </button>
              <h2>
                {activeSection === "dashboard" && "Dashboard"}
                {activeSection === "chat" && "Chat"}
                {activeSection === "calls" && "Calls"}
                {activeSection === "profile" && "Profile"}
              </h2>
            </div>

            {activeSection === "dashboard" && (
              <Dashboard
                userEmail={userEmail}
                darkMode={darkMode}
                chatHistory={chatHistory}
              />
            )}
            {activeSection === "chat" && (
              <Chat
                userId={userId}
                darkMode={darkMode}
                chat={chat}
                setChat={setChat}
                currentChatId={currentChatId}
                setCurrentChatId={setCurrentChatId}
                newChat={newChat}
              />
            )}
            {activeSection === "calls" && (
              <Calls
                userId={userId}
                userEmail={userEmail}
                userName={userName}
                darkMode={darkMode}
              />
            )}
            {activeSection === "profile" && (
              <Profile
                userId={userId}
                userEmail={userEmail}
                userName={userName}
                darkMode={darkMode}
                updateProfile={updateUserProfile}
              />
            )}
          </main>
        </div>
      )}
    </div>
  );
}

export default App;
