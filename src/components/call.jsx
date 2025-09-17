import { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import { motion } from "framer-motion";

// Initialize Vapi with public key from .env
const vapi = new Vapi(import.meta.env.VITE_VAPI_PUBLIC_KEY);

export default function Calls({ userId, userEmail, userName, darkMode }) {
  const [callActive, setCallActive] = useState(false);
  const [transcripts, setTranscripts] = useState([]);
  const [callId, setCallId] = useState(null); // Store callId for use in handleCallEnd
  const transcriptBoxRef = useRef(null);
  const hasSavedRef = useRef(false); // To prevent duplicate saves

  // Scroll transcripts automatically
  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [transcripts]);

  // VAPI event handlers
  useEffect(() => {
    const handleCallStart = () => {
      setCallActive(true);
      setTranscripts([{ role: "system", content: "✅ Call started" }]);
      hasSavedRef.current = false;

      const email = userEmail || localStorage.getItem("user_email") || "Unknown Email";
      const name = userName || localStorage.getItem("user_name") || email.split("@")[0] || "Unknown User";
      console.log(`Call started with userEmail: ${email}, userName: ${name}`);
    };

    const handleCallEnd = () => {
      setCallActive(false);

      const email = userEmail || localStorage.getItem("user_email") || "Unknown Email";
      const name = userName || localStorage.getItem("user_name") || email.split("@")[0] || "Unknown User";

      if (!hasSavedRef.current && userId && transcripts.length > 0) {
        const existing = JSON.parse(localStorage.getItem(`callHistory_${userId}`) || "[]");
        const callStartData = callId ? JSON.parse(localStorage.getItem(`call_start_${callId}`) || "{}") : {};
        const newCall = {
          id: Date.now(),
          title: `Call ${new Date().toLocaleString()}`,
          user_id: userId,
          email,
          name,
          call_id: callId, // Include call_id
          call_start_data: callStartData, // Include fallback data
          messages: [...transcripts, { role: "system", content: "❌ Call ended" }],
          timestamp: new Date().toISOString(),
        };

        localStorage.setItem(`callHistory_${userId}`, JSON.stringify([...existing, newCall]));
        hasSavedRef.current = true;

        // Send to webhook
        fetch(`${import.meta.env.VITE_AUTH_API}/webhook`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newCall),
        }).then(response => {
          if (!response.ok) {
            console.error(`Failed to send end call webhook: ${response.status} ${response.statusText}`);
          } else {
            console.log(`End call webhook sent successfully for callId: ${callId}, email: ${email}`);
          }
        }).catch(err => console.error("Webhook error:", err));
      }

      setTranscripts(prev => [...prev, { role: "system", content: "❌ Call ended" }]);
    };

    const handleMessage = (message) => {
      if (message.type === "transcript") {
        setTranscripts(prev => [...prev, { role: message.role, content: message.transcript }]);
      }
    };

    vapi.on("call-start", handleCallStart);
    vapi.on("call-end", handleCallEnd);
    vapi.on("message", handleMessage);

    return () => {
      vapi.off("call-start", handleCallStart);
      vapi.off("call-end", handleCallEnd);
      vapi.off("message", handleMessage);
    };
  }, [userId, userEmail, userName, transcripts, callId]);

  // Start call with metadata so webhook always gets email and name
  const startCall = async () => {
    const email = userEmail || localStorage.getItem("user_email") || "Unknown Email";
    const name = userName || localStorage.getItem("user_name") || email.split("@")[0] || "Unknown User";

    try {
      const call = await vapi.start(import.meta.env.VITE_ASSISTANT_ID, {
        metadata: { user_email: email, user_name: name, user_id: userId },
      });

      if (!call || !call.id) {
        console.error("Failed to get call ID from VAPI");
        return;
      }

      setCallId(call.id); // Store callId for use in handleCallEnd
      console.log(`Call started with callId: ${call.id}, userEmail: ${email}, userName: ${name}`);

      // Save call start data to server
      const response = await fetch(`${import.meta.env.VITE_AUTH_API}/webhook/call-start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          call_id: call.id,
          email,
          user_name: name,
          user_id: userId,
        }),
      });

      if (!response.ok) {
        console.error(`Failed to save call start data: ${response.status} ${response.statusText}`);
        // Fallback: Store in local storage
        localStorage.setItem(`call_start_${call.id}`, JSON.stringify({ call_id: call.id, email, user_name: name, user_id: userId }));
      } else {
        console.log(`Call start data saved successfully for callId: ${call.id}, email: ${email}`);
      }
    } catch (err) {
      console.error("Error starting call or saving call start:", err);
      // Fallback: Store in local storage
      if (callId) {
        localStorage.setItem(`call_start_${callId}`, JSON.stringify({ call_id: callId, email, user_name: name, user_id: userId }));
      }
    }
  };

  const endCall = () => vapi.stop();

  return (
    <motion.div
      className="call-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="call-box">
        <h2>🎤 Voice Assistant</h2>
        <div id="transcripts" ref={transcriptBoxRef} className="transcript-box">
          {transcripts.length === 0 ? (
            <em>Transcripts will appear here...</em>
          ) : (
            transcripts.map((t, i) => (
              <p
                key={i}
                className={t.role === "user" ? "user" : t.role === "assistant" ? "assistant" : "system"}
              >
                {t.role === "user" ? "You" : t.role === "assistant" ? "Assistant" : ""}: {t.content}
              </p>
            ))
          )}
        </div>

        <div className="call-buttons">
          {!callActive ? (
            <button className="start-btn" onClick={startCall}>
              ▶️ Start Call
            </button>
          ) : (
            <button className="end-btn" onClick={endCall}>
              ⏹ End Call
            </button>
          )}
        </div>
      </div>

      <style>{`
        .call-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.7);
          display: flex;
          justify-content: center;
          align-items: center;
          z-index: 1000;
        }
        .call-box {
          background: white;
          border-radius: 16px;
          padding: 20px;
          width: 400px;
          max-width: 90%;
          box-shadow: 0 8px 30px rgba(0,0,0,0.2);
          text-align: center;
        }
        .transcript-box {
          margin: 20px 0;
          padding: 10px;
          border: 1px solid #ccc;
          height: 200px;
          overflow-y: auto;
          background: #f9f9f9;
          text-align: left;
        }
        .user { color: blue; }
        .assistant { color: green; }
        .system { color: gray; font-style: italic; }
        .call-buttons {
          display: flex;
          justify-content: space-around;
          margin-top: 15px;
        }
        .start-btn {
          background: #4caf50;
          color: white;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        }
        .end-btn {
          background: #e53935;
          color: white;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        }
      `}</style>
    </motion.div>
  );
}