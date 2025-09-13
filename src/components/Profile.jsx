import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "../App.css";

export default function Profile({ userId, userEmail, userName, darkMode, updateProfile }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [avatar, setAvatar] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (userId) {
      const savedProfile = localStorage.getItem(`profile_${userId}`);
      if (savedProfile) {
        const { name: savedName, email: savedEmail, avatar: savedAvatar } = JSON.parse(savedProfile);
        setName(savedName || userName || "");
        setEmail(savedEmail || userEmail || "");
        setAvatar(savedAvatar || "");
      } else {
        setName(userName || "");
        setEmail(userEmail || "");
        setAvatar("");
      }
    }
  }, [userId, userName, userEmail]);

  useEffect(() => {
    if (userId && (name || email || avatar)) {
      localStorage.setItem(
        `profile_${userId}`,
        JSON.stringify({ name, email, avatar })
      );
    }
  }, [name, email, avatar, userId]);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const avatarData = e.target.result;
        setAvatar(avatarData);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!name.trim() || !email.trim()) {
      setMessage("Name and email cannot be empty");
      setTimeout(() => setMessage(""), 3000);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      await updateProfile(name, email, avatar);
      setMessage("Profile updated successfully!");
      setTimeout(() => setMessage(""), 3000);
    } catch (error) {
      console.error("Error updating profile:", error);
      setMessage("Error updating profile");
      setTimeout(() => setMessage(""), 3000);
    }

    setLoading(false);
  };

  return (
    <motion.div
      className={`profile-section ${darkMode ? "dark" : ""}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="profile-header">
        <motion.h2
          initial={{ x: -20 }}
          animate={{ x: 0 }}
          transition={{ delay: 0.2 }}
        >
          Profile Settings
        </motion.h2>
        <motion.p
          initial={{ x: -20 }}
          animate={{ x: 0 }}
          transition={{ delay: 0.3 }}
        >
          Manage your account information
        </motion.p>
      </div>

      <motion.div
        className="profile-content"
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="profile-card">
          <motion.div
            className="avatar-section"
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <div className="avatar-preview">
              <AnimatePresence>
                {avatar ? (
                  <motion.img
                    key="avatar"
                    src={avatar}
                    alt="Profile"
                    className="profile-avatar"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.3 }}
                  />
                ) : (
                  <motion.div
                    key="placeholder"
                    className="avatar-placeholder"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.3 }}
                  >
                    {name ? name.charAt(0).toUpperCase() : userEmail ? userEmail.charAt(0).toUpperCase() : "U"}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <label htmlFor="avatar-upload" className="avatar-upload-btn">
              Change Photo
            </label>
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: "none" }}
            />
          </motion.div>

          <div className="profile-form">
            <motion.div
              className="form-group"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="form-input"
              />
            </motion.div>

            <motion.div
              className="form-group"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="form-input"
              />
            </motion.div>

            <motion.div
              className="form-group"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
            >
              <label>User ID</label>
              <input
                type="text"
                value={userId}
                disabled
                className="disabled-field"
              />
              <small>Your unique identifier</small>
            </motion.div>

            <AnimatePresence>
              {message && (
                <motion.div
                  className={`message ${message.includes("Error") ? "error" : "success"}`}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  {message}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              onClick={handleSaveProfile}
              disabled={loading}
              className="save-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              {loading ? "Saving..." : "Save Changes"}
            </motion.button>
          </div>
        </div>
      </motion.div> 
    </motion.div>
  );
}