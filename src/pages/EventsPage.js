// src/pages/EventsPage.js
import React, { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import {
  IconCalendar,
  IconMapPin,
  IconSparkles,
  IconPlus,
  IconX,
  IconUsers,
} from "../components/Icons";
import { generateEventAgenda } from "../services/aiEngine";
import {
  getEvents,
  updateEventRSVP,
  createEventWithAI,
  createCustomEvent,
} from "../services/dataService";

const CATEGORIES = [
  "All",
  "Virtual Tech Talk",
  "City Chapter Meetup",
  "Annual Alumni Reunion",
  "Hackathon",
];

const CreateEventModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({
    title: "",
    category: "Virtual Tech Talk",
    date: "Jan 25, 2027 • 7:00 PM IST",
    location: "Google Meet (Online)",
    host: "CEC Alumni Chapter",
    description: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createCustomEvent(form);
    toast.success("Event published!");
    onCreated();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid var(--border-color)" }}>
          <h3 style={{ margin: 0 }}>Host Alumni Event or Meetup</h3>
          <button onClick={onClose} className="btn-ghost"><IconX /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Event Title *</label>
          <input className="input-box" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Bengaluru Alumni Coffee Meetup" />
          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Category</label>
              <select className="input-box" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Date & Time *</label>
              <input className="input-box" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
            </div>
          </div>
          <div className="grid-2" style={{ gap: 10 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Location / Link *</label>
              <input className="input-box" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Host *</label>
              <input className="input-box" value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} required />
            </div>
          </div>
          <label style={{ fontSize: 12, fontWeight: 600 }}>Description *</label>
          <textarea className="input-box" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Event</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const EventsPage = () => {
  const [events, setEvents] = useState([]);
  const [category, setCategory] = useState("All");
  const [agendas, setAgendas] = useState({});
  const [loadingAgendaId, setLoadingAgendaId] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const loadEvents = () => setEvents(getEvents());

  useEffect(() => {
    loadEvents();
    window.addEventListener("ca:data-updated", loadEvents);
    return () => window.removeEventListener("ca:data-updated", loadEvents);
  }, []);

  const handleRSVP = (eventId, status) => {
    const target = events.find((e) => e.id === eventId);
    const nextStatus = target?.rsvpStatus === status ? null : status;
    updateEventRSVP(eventId, nextStatus);
    toast.success(
      nextStatus === "going"
        ? "You're on the Going list!"
        : nextStatus === "interested"
        ? "Marked as Interested"
        : "RSVP cleared"
    );
  };

  const handleGenerateAgenda = async (ev) => {
    if (agendas[ev.id]) {
      setAgendas((prev) => {
        const copy = { ...prev };
        delete copy[ev.id];
        return copy;
      });
      return;
    }
    setLoadingAgendaId(ev.id);
    const text = await generateEventAgenda(ev);
    setAgendas((prev) => ({ ...prev, [ev.id]: text }));
    setLoadingAgendaId(null);
  };

  const handleDownloadICS = (ev) => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `SUMMARY:${ev.title}`,
      `LOCATION:${ev.location}`,
      `DESCRIPTION:${ev.description}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Calendar invite (.ics) downloaded!");
  };

  const handleCreateAIEvent = () => {
    createEventWithAI();
    toast.success("ConnectAI scheduled a new alumni session!");
  };

  const filtered = useMemo(
    () => (category === "All" ? events : events.filter((e) => e.category === category)),
    [events, category]
  );

  return (
    <div style={{ maxWidth: 740, margin: "0 auto" }}>
      {showCreateModal && (
        <CreateEventModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            loadEvents();
          }}
        />
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Events & Reunions</h1>
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
            Virtual tech talks, city chapter meetups & annual Chaibasa reunions
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleCreateAIEvent} className="btn-ai">
            <IconSparkles size={14} /> AI Suggest Meetup
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn-primary">
            <IconPlus size={15} /> Host Event
          </button>
        </div>
      </div>

      <div className="pill-tabs" style={{ marginBottom: 16 }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`pill-tab ${category === cat ? "active" : ""}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.map((ev) => (
        <div key={ev.id} className="card card-interactive fade-in-up">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                <span className="badge badge-indigo">{ev.category}</span>
                {ev.ai_generated && <span className="badge badge-emerald"><IconSparkles size={11} /> ConnectAI</span>}
                {ev.rsvpStatus === "going" && <span className="badge badge-emerald">✓ Going</span>}
                {ev.rsvpStatus === "interested" && <span className="badge badge-amber">★ Interested</span>}
              </div>
              <h3 style={{ margin: "0 0 6px", fontSize: 17 }}>{ev.title}</h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 12.5, color: "var(--text-muted)" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <IconCalendar size={14} /> {ev.date}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <IconMapPin size={14} /> {ev.location}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <IconUsers size={14} /> {ev.attendees} attending
                </span>
              </div>
            </div>
          </div>

          <p style={{ margin: "12px 0", fontSize: 14, lineHeight: 1.55, color: "var(--text-secondary)" }}>
            {ev.description}
          </p>
          <div style={{ fontSize: 12.5, color: "var(--text-muted)", marginBottom: 12 }}>
            Hosted by <strong style={{ color: "var(--text-main)" }}>{ev.host}</strong>
          </div>

          {agendas[ev.id] && (
            <div
              className="surface-subtle fade-in-up"
              style={{
                padding: "12px 14px",
                marginBottom: 12,
                whiteSpace: "pre-wrap",
                fontSize: 13,
                lineHeight: 1.55,
                borderColor: "var(--primary-border)",
              }}
            >
              {agendas[ev.id]}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", paddingTop: 10, borderTop: "1px solid var(--border-color)" }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                onClick={() => handleRSVP(ev.id, "going")}
                className={ev.rsvpStatus === "going" ? "btn-primary" : "btn-secondary"}
              >
                {ev.rsvpStatus === "going" ? "✓ Going" : "RSVP Going"}
              </button>
              <button
                onClick={() => handleRSVP(ev.id, "interested")}
                className={ev.rsvpStatus === "interested" ? "btn-ai" : "btn-secondary"}
              >
                {ev.rsvpStatus === "interested" ? "★ Interested" : "Interested"}
              </button>
              <button
                onClick={() => handleGenerateAgenda(ev)}
                disabled={loadingAgendaId === ev.id}
                className="btn-ai"
              >
                <IconSparkles size={13} />
                {loadingAgendaId === ev.id
                  ? "Summarizing..."
                  : agendas[ev.id]
                  ? "Hide AI Agenda"
                  : "AI Summary & Agenda"}
              </button>
            </div>

            <button onClick={() => handleDownloadICS(ev)} className="btn-ghost" style={{ fontSize: 12.5 }}>
              + Add to Calendar
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default EventsPage;
