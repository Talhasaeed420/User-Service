import React, { useState, useEffect } from "react";

export default function Auth({ setUserId, setUserEmail, setUserName, setAvatar, darkMode }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("login");

  useEffect(() => {
    setEmail("");
    setPassword("");
    setName("");
  }, [mode]);

  const handleAuth = async () => {
    if (
      (mode === "register" && (!name || !email || !password)) ||
      (mode === "login" && (!email || !password))
    ) {
      return alert("Please fill all fields!");
    }

    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/users/login" : "/users/register";
      const body = mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(`${import.meta.env.VITE_AUTH_API}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (data.user_id) {
        // Use backend returned values if available
        const userNameFromBackend = data.name || name || email.split("@")[0];
        const userEmailFromBackend = data.email || email;

        localStorage.setItem("user_id", data.user_id);
        localStorage.setItem("user_email", userEmailFromBackend);
        localStorage.setItem("user_name", userNameFromBackend);

        setUserId(data.user_id);
        setUserEmail(userEmailFromBackend);
        setUserName(userNameFromBackend);
        setAvatar(data.avatar || "");
      } else {
        alert(data.detail || data.message || "Something went wrong");
      }
    } catch (err) {
      console.error("Auth error:", err);
      alert("Request failed");
    }

    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1 style={{ marginLeft: "40px" }}>MediChat</h1>
        </div>

        <br />
        <h2>{mode === "login" ? "Welcome Back" : "Create Account"}</h2>

        {mode === "register" && (
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button onClick={handleAuth} disabled={loading}>
          {loading
            ? "Processing..."
            : mode === "login"
            ? "Sign In"
            : "Create Account"}
        </button>

        <p className="auth-switch">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}{" "}
          <span onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Sign Up" : "Sign In"}
          </span>
        </p>
      </div>
    </div>
  );
}
