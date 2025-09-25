import React, { useState } from "react";

// 🔥 Helper to calculate total call minutes
export function getTotalCallMinutes(appointments) {
  return appointments.reduce((sum, appt) => {
    if (appt.source === "book_call") {
      const minutes = appt.call_duration_minutes ?? appt.callDurationMinutes ?? 0;
      const seconds = appt.call_duration_seconds ?? appt.callDurationSeconds ?? 0;
      const total = minutes + seconds / 60;
      return sum + total;
    }
    return sum;
  }, 0);
}

export default function Appointments({ userEmail, darkMode, setActiveSection }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPopup, setShowPopup] = useState(false);

  const getAppointmentStatus = (appointmentTime) => {
    const now = new Date();
    const appointmentDate = new Date(appointmentTime);
    return appointmentDate > now ? "upcoming" : "completed";
  };

  const renderSourceBadge = (source) => {
    const sourceConfig = {
      book_call: { text: "By Call", class: "source-call bg-blue-100 text-blue-800" },
      book_chat: { text: "By Chat", class: "source-chat bg-green-100 text-green-800" },
      book_unknown: { text: "Unknown", class: "source-unknown bg-gray-100 text-gray-800" },
    };

    const config = sourceConfig[source] || sourceConfig.book_unknown;

    return (
      <span className={`source-badge inline-block px-2 py-1 rounded text-sm font-medium ${config.class}`}>
        {config.text}
      </span>
    );
  };

  const renderStatusBadge = (status) => {
    const statusConfig = {
      upcoming: { text: "Upcoming", class: "status-upcoming bg-yellow-100 text-yellow-800" },
      completed: { text: "Completed", class: "status-completed bg-green-100 text-green-800" },
    };

    const config = statusConfig[status] || { text: status, class: "bg-gray-100 text-gray-800" };

    return (
      <span className={`status-badge inline-block px-2 py-1 rounded text-sm font-medium ${config.class}`}>
        {config.text}
      </span>
    );
  };

  const formatDuration = (minutes, seconds) => {
    let totalSeconds = 0;
    if (minutes != null) totalSeconds += Math.round(minutes * 60);
    if (seconds != null) totalSeconds += Math.round(seconds);

    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}m ${secs}s`;
  };

  const renderCallDuration = (appointment) => {
    if (appointment.source === "book_call") {
      const minutes = appointment.call_duration_minutes ?? appointment.callDurationMinutes;
      const seconds = appointment.call_duration_seconds ?? appointment.callDurationSeconds;

      if (minutes != null || seconds != null) {
        return (
          <div className="appointment-duration mt-1">
            <span className="bycall-tag inline-block px-2 py-1 rounded text-sm font-medium bg-blue-200 text-blue-900">
              Duration:
            </span>
            <span> {formatDuration(minutes, seconds)}</span>
          </div>
        );
      }
      return <div className="appointment-duration mt-1 text-gray-500 italic">Duration: Not available</div>;
    }
    return null;
  };

  const fetchAppointments = async () => {
    if (!userEmail) {
      console.log("⚠ No email provided");
      setError("No email provided");
      return;
    }

    console.log("🔄 Fetching appointments for:", userEmail);

    setLoading(true);
    setError("");
    try {
      const url = `${import.meta.env.VITE_AUTH_API}/appointments-by-email?email=${encodeURIComponent(userEmail)}`;
      const res = await fetch(url, {
  headers: {
    "ngrok-skip-browser-warning": "true",
  },
});

      const text = await res.text();
      console.log("📄 Raw response:", text);

      let data;
      try {
        data = JSON.parse(text);
        console.log("✅ Parsed Appointments:", data);
      } catch (e) {
        console.error("❌ Response not JSON:", text);
        setError("Invalid response from server");
        setAppointments([]);
        return;
      }

      if (Array.isArray(data)) {
        setAppointments(data);
      } else {
        setAppointments([]);
        setError("No appointments found");
      }
    } catch (err) {
      console.error("❌ Error fetching appointments:", err);
      setError("Failed to fetch appointments");
      setAppointments([]);
    }
    setLoading(false);
  };

  const handleSchedule = () => setShowPopup(true);

  const handleChoice = (choice) => {
    setShowPopup(false);
    if (choice === "chat") setActiveSection("chat");
    else if (choice === "call") window.location.href = "tel:+1923";
  };

  return (
    <div className="appointments-section p-4">
      <h3 className="text-xl font-bold mb-4">📅 Your Appointments</h3>

      <button
        onClick={fetchAppointments}
        disabled={loading}
        className={`px-4 py-2 rounded ${
          loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600 text-white"
        }`}
      >
        {loading ? "⏳ Loading..." : "🔄 Refresh Appointments"}
      </button>

      {error && <div className="error-message text-red-500 mt-2">{error}</div>}

      {appointments.length === 0 && !error && !loading && (
        <div className="empty-state text-gray-500 mt-2">No appointments found.</div>
      )}

      <ul className="appointments-list mt-4 space-y-4">
        {appointments.map((appt, idx) => {
          const status = getAppointmentStatus(appt.appointment_time);
          return (
            <li key={idx} className="appointment-item border p-4 rounded shadow-sm">
              <div className="appointment-top-row flex space-x-2 mb-2">
                {renderStatusBadge(status)}
                {renderSourceBadge(appt.source)}
              </div>
              <div className="appointment-details">
                <div className="appointment-names font-semibold">
            Id: {appt._id?.$oid || appt._id || "No ID"} <br /> {appt.patient_name} with {appt.doctor_name}
            <br />
             Status: {appt.status}

                </div>
                <div className="appointment-time text-gray-600">
                  {new Date(appt.appointment_time).toLocaleString()}
                </div>
                <div className="appointment-reason text-gray-500 italic">Reason: {appt.reason}</div>
                {renderCallDuration(appt)}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
