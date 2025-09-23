import React, { useState, useEffect } from "react";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import Appointments from "./Appointment"; 
import Call from "./call"; // Ensure Call component is imported

ChartJS.register(ArcElement, Tooltip, Legend);

export default function Dashboard({ userEmail, darkMode, chatHistory, setActiveSection }) {
  const [appointments, setAppointments] = useState([]);
  const [appointmentStats, setAppointmentStats] = useState({ total: 0, upcoming: 0, completed: 0 });
  const [sourceStats, setSourceStats] = useState({ byCall: 0, byChat: 0 });
  const [totalCallSeconds, setTotalCallSeconds] = useState(0);
  const [showCall, setShowCall] = useState(false); // Add showCall state

  // Chat Analytics
  const totalChats = chatHistory.length;
  const totalMessages = chatHistory.reduce((sum, chat) => sum + (chat.messages?.length || 0), 0);
  const averageMessagesPerChat = totalChats > 0 ? (totalMessages / totalChats).toFixed(2) : 0;

  const chatChartData = {
    labels: ["Total Chats", "Total Messages", "Avg Messages/Chat"],
    datasets: [
      {
        data: [totalChats, totalMessages, averageMessagesPerChat],
        backgroundColor: [
          darkMode ? "rgba(14, 165, 233, 0.8)" : "rgba(37, 99, 235, 0.8)",
          darkMode ? "rgba(16, 185, 129, 0.8)" : "rgba(16, 185, 129, 0.8)",
          darkMode ? "rgba(244, 63, 94, 0.8)" : "rgba(239, 68, 68, 0.8)",
        ],
        borderColor: [
          darkMode ? "rgba(14, 165, 233, 1)" : "rgba(37, 99, 235, 1)",
          darkMode ? "rgba(16, 185, 129, 1)" : "rgba(16, 185, 129, 1)",
          darkMode ? "rgba(244, 63, 94, 1)" : "rgba(239, 68, 68, 1)",
        ],
        borderWidth: 1,
      },
    ],
  };

  // Source chart data
  const sourceChartData = {
    labels: ["By Call", "By Chat"],
    datasets: [
      {
        data: [sourceStats.byCall, sourceStats.byChat],
        backgroundColor: [
          darkMode ? "rgba(239, 68, 68, 0.8)" : "rgba(220, 38, 38, 0.8)", 
          darkMode ? "rgba(34, 197, 94, 0.8)" : "rgba(21, 128, 61, 0.8)", 
        ],
        borderColor: [
          darkMode ? "rgba(239, 68, 68, 1)" : "rgba(220, 38, 38, 1)",
          darkMode ? "rgba(34, 197, 94, 1)" : "rgba(21, 128, 61, 1)",
        ],
        borderWidth: 1,
      },
    ],
  };

  // Fetch appointments and calculate stats
  useEffect(() => {
    const fetchAppointments = async () => {
      if (!userEmail) return;
      try {
        const url = `http://127.0.0.1:8000/appointments-by-email?email=${encodeURIComponent(userEmail)}`;
        const res = await fetch(url);
        const data = await res.json();
        console.log("Appointments data:", data);
        if (Array.isArray(data)) {
          setAppointments(data);
          const upcoming = data.filter(appt => new Date(appt.appointment_time) > new Date()).length;
          const completed = data.length - upcoming;
          const byCall = data.filter(appt => appt.source === "book_call").length;
          const byChat = data.filter(appt => appt.source === "book_chat").length;

          // Calculate total SECONDS from call_duration_minutes (float minutes)
          let totalSecs = 0;
          data.forEach(appt => {
            if (appt.source === "book_call") {
              if (appt.call_duration_minutes) {
                totalSecs += appt.call_duration_minutes * 60;
              } else if (appt.start_time && appt.end_time) {
                const start = new Date(appt.start_time);
                const end = new Date(appt.end_time);
                totalSecs += Math.max(0, (end - start) / 1000); 
              }
            }
          });

          setAppointmentStats({ total: data.length, upcoming, completed });
          setSourceStats({ byCall, byChat });
          setTotalCallSeconds(totalSecs);
        } else {
          setAppointments([]);
          setAppointmentStats({ total: 0, upcoming: 0, completed: 0 });
          setSourceStats({ byCall: 0, byChat: 0 });
          setTotalCallSeconds(0);
        }
      } catch (err) {
        console.error("Error fetching appointments:", err);
        setAppointments([]);
        setAppointmentStats({ total: 0, upcoming: 0, completed: 0 });
        setSourceStats({ byCall: 0, byChat: 0 });
        setTotalCallSeconds(0);
      }
    };
    fetchAppointments();
  }, [userEmail]);

  // Convert seconds → mm:ss string
  const formatTotalCallTime = () => {
    const mins = Math.floor(totalCallSeconds / 60);
    const secs = Math.floor(totalCallSeconds % 60);
    return `${mins}m ${secs}s`;
  };

  const appointmentChartData = {
    labels: ["Total Appointments", "Upcoming", "Completed"],
    datasets: [
      {
        data: [appointmentStats.total, appointmentStats.upcoming, appointmentStats.completed],
        backgroundColor: [
          darkMode ? "rgba(139, 92, 246, 0.8)" : "rgba(124, 58, 237, 0.8)",
          darkMode ? "rgba(251, 191, 36, 0.8)" : "rgba(245, 158, 11, 0.8)",
          darkMode ? "rgba(74, 222, 128, 0.8)" : "rgba(34, 197, 94, 0.8)",
        ],
        borderColor: [
          darkMode ? "rgba(139, 92, 246, 1)" : "rgba(124, 58, 237, 1)",
          darkMode ? "rgba(251, 191, 36, 1)" : "rgba(245, 158, 11, 1)",
          darkMode ? "rgba(74, 222, 128, 1)" : "rgba(34, 197, 94, 1)",
        ],
        borderWidth: 1,
      },
    ],
  };

  // Call Minutes chart
  const callMinutesChartData = {
    labels: ["Total Call Time"],
    datasets: [
      {
        data: [Math.round(totalCallSeconds / 60)], // show minutes in chart
        backgroundColor: [
          darkMode ? "rgba(59, 130, 246, 0.8)" : "rgba(37, 99, 235, 0.8)",
        ],
        borderColor: [
          darkMode ? "rgba(59, 130, 246, 1)" : "rgba(37, 99, 235, 1)",
        ],
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
        labels: {
          font: {
            size: 14,
            family: "'Segoe UI', sans-serif",
            weight: "500",
          },
          color: darkMode ? "#f1f5f9" : "#1e293b",
        },
      },
      tooltip: {
        backgroundColor: darkMode ? "#1e293b" : "#ffffff",
        titleColor: darkMode ? "#f1f5f9" : "#1e293b",
        bodyColor: darkMode ? "#f1f5f9" : "#1e293b",
      },
    },
  };

  // Render Call component if showCall is true
  if (showCall) {
    return <Call userId={userEmail} onClose={() => setShowCall(false)} />;
  }

  return (
    <div className="dashboard-section">
      <div className="dashboard-header">
        <h2 className="dashboard-title">Dashboard</h2>
        <div className="dashboard-header-buttons">
          <button className="call-btn" onClick={() => setShowCall(true)}>
            📞 Call
          </button>
        </div>
        <br />
      </div>
      <div className="analytics-grid">
        <section className="analytics-section">
          <h3>Chat Analytics</h3>
          <div className="analytics-chart">
            <Doughnut data={chatChartData} options={chartOptions} />
          </div>
        </section>
        <section className="analytics-section">
          <h3>Appointment Analytics</h3>
          <div className="analytics-chart">
            <Doughnut data={appointmentChartData} options={chartOptions} />
          </div>
        </section>
        <section className="analytics-section">
          <h3>Booking Source Analytics</h3>
          <div className="analytics-chart">
            <Doughnut data={sourceChartData} options={chartOptions} />
          </div>
        </section>
        <section className="analytics-section">
          <h3>Total Call Time</h3>
          <div className="analytics-chart">
            <Doughnut data={callMinutesChartData} options={chartOptions} />
          </div>
          <p className="text-center mt-2 font-medium">
            {formatTotalCallTime()}
          </p>
        </section>
      </div>
      <Appointments userEmail={userEmail} darkMode={darkMode} setActiveSection={setActiveSection} />
    </div>
  );
}