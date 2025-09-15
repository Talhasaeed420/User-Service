import { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import { motion } from "framer-motion";

// Initialize Vapi once outside the component
const vapi = new Vapi("a150d792-c0c8-4dbc-b8ae-609d206ac067");

export default function Call({ userId, onClose }) {
  const [callActive, setCallActive] = useState(false);
  const [transcripts, setTranscripts] = useState([]);
  const transcriptBoxRef = useRef(null);
  const hasSavedRef = useRef(false); // To prevent duplicate saves

  useEffect(() => {
    // Call events
    const handleCallStart = () => {
      setCallActive(true);
      setTranscripts([{ role: "system", content: "✅ Call started" }]);
      hasSavedRef.current = false; // Reset save flag when call starts
    };

    const handleCallEnd = () => {
      setCallActive(false);
      
      // Only save if we haven't already saved this call
      if (!hasSavedRef.current && userId && transcripts.length > 0) {
        const existing = JSON.parse(localStorage.getItem(`callHistory_${userId}`) || "[]");
        const newCall = {
          id: Date.now(),
          title: `Call ${new Date().toLocaleString()}`,
          messages: [...transcripts, { role: "system", content: "❌ Call ended" }],
          timestamp: new Date().toISOString(),
        };
        localStorage.setItem(`callHistory_${userId}`, JSON.stringify([...existing, newCall]));
        hasSavedRef.current = true;
      }
      
      setTranscripts(prev => [...prev, { role: "system", content: "❌ Call ended" }]);
    };

    // Transcript messages
    const handleMessage = (message) => {
      if (message.type === "transcript") {
        setTranscripts((prev) => [...prev, { role: message.role, content: message.transcript }]);
      }
    };

    // Add event listeners
    vapi.on("call-start", handleCallStart);
    vapi.on("call-end", handleCallEnd);
    vapi.on("message", handleMessage);

    // Cleanup function
    return () => {
      vapi.off("call-start", handleCallStart);
      vapi.off("call-end", handleCallEnd);
      vapi.off("message", handleMessage);
    };
  }, [userId, transcripts]);

  useEffect(() => {
    if (transcriptBoxRef.current) {
      transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    }
  }, [transcripts]);

  const startCall = () => {
    vapi.start("49223f01-a330-46e3-bdcc-0f066b9c8578");
  };

  const endCall = () => {
    vapi.stop();
  };

  return (
    <motion.div
      className="call-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="call-box">
        <h2>🎤 Voice Assistant</h2>
        <div
          id="transcripts"
          ref={transcriptBoxRef}
          className="transcript-box"
        >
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
          <button className="close-btn" onClick={onClose}>
            ✖ Close
          </button>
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
        .close-btn {
          background: #777;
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