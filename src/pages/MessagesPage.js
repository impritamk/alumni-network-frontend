// src/pages/MessagesPage.js
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../App";
import {
  Avatar,
  IconSearch,
  IconSparkles,
  IconSend,
  IconTrash,
  IconCheckVerified,
  IconArrowLeft,
} from "../components/Icons";
import {
  getInboxThreads,
  openOrCreateThread,
  sendThreadMessage,
  appendPartnerReply,
  deleteThread,
  getAlumniDirectory,
} from "../services/dataService";
import { generateIcebreaker, generateSmartReplies } from "../services/aiEngine";

const MessagesPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetUserId = searchParams.get("userId");

  const [threads, setThreads] = useState([]);
  const [alumni, setAlumni] = useState([]);
  const [activePartnerId, setActivePartnerId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [smartReplies, setSmartReplies] = useState([]);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [draftingIcebreaker, setDraftingIcebreaker] = useState(false);
  const bottomRef = useRef(null);

  const refreshThreads = useCallback(() => {
    setThreads(getInboxThreads());
  }, []);

  useEffect(() => {
    refreshThreads();
    getAlumniDirectory().then(setAlumni);
    window.addEventListener("ca:data-updated", refreshThreads);
    return () => window.removeEventListener("ca:data-updated", refreshThreads);
  }, [refreshThreads]);

  useEffect(() => {
    if (targetUserId) {
      openOrCreateThread(targetUserId);
      setActivePartnerId(String(targetUserId));
      refreshThreads();
    } else if (!activePartnerId && threads.length > 0) {
      setActivePartnerId(String(threads[0].partnerId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUserId]);

  const activeThread = threads.find((t) => String(t.partnerId) === String(activePartnerId)) || null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    if (activeThread) {
      generateSmartReplies(activeThread.messages, activeThread.partner, user).then(setSmartReplies);
    } else {
      setSmartReplies([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePartnerId, activeThread?.messages?.length]);

  const handleSelectThread = (partnerId) => {
    openOrCreateThread(partnerId);
    setActivePartnerId(String(partnerId));
    setSearchParams({ userId: partnerId }, { replace: true });
    refreshThreads();
  };

  const handleSend = (e, overrideText = null) => {
    if (e) e.preventDefault();
    const text = (overrideText ?? draft).trim();
    if (!text || !activePartnerId) return;

    sendThreadMessage(activePartnerId, text, user?.id);
    if (!overrideText) setDraft("");
    refreshThreads();

    // Simulate realistic alumni reply with typing indicator
    setPartnerTyping(true);
    setTimeout(() => {
      appendPartnerReply(activePartnerId, text);
      setPartnerTyping(false);
      refreshThreads();
    }, 1100);
  };

  const handleIcebreaker = async () => {
    if (!activeThread?.partner) return;
    setDraftingIcebreaker(true);
    const msg = await generateIcebreaker(activeThread.partner, user);
    setDraft(msg);
    setDraftingIcebreaker(false);
    toast.success("AI Icebreaker inserted!");
  };

  const handleDeleteChat = () => {
    if (!activePartnerId) return;
    if (!window.confirm("Delete this conversation?")) return;
    deleteThread(activePartnerId);
    setActivePartnerId(null);
    setSearchParams({}, { replace: true });
    refreshThreads();
    toast.success("Conversation deleted");
  };

  const filteredThreads = threads.filter((t) => {
    if (!searchQuery.trim()) return true;
    const name = `${t.partner?.first_name || ""} ${t.partner?.last_name || ""} ${t.partner?.company || ""}`.toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  const quickStartAlumni = alumni.filter(
    (a) =>
      String(a.id) !== String(user?.id) &&
      !threads.some((t) => String(t.partnerId) === String(a.id))
  );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>Messages Inbox</h1>
          <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--text-muted)" }}>
            Direct messaging with AI Icebreakers & smart reply suggestions
          </p>
        </div>
      </div>

      <div className="messages-shell">
        {/* LEFT CONVERSATION LIST */}
        <div
          className={`messages-sidebar ${activePartnerId ? "hidden-mobile" : ""}`}
          style={{
            borderRight: "1px solid var(--border-color)",
            display: "flex",
            flexDirection: "column",
            background: "var(--card-bg)",
            minHeight: 0,
          }}
        >
          <div style={{ padding: 12, borderBottom: "1px solid var(--border-color)" }}>
            <div className="surface-subtle" style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px" }}>
              <span style={{ color: "var(--text-muted)" }}><IconSearch size={14} /></span>
              <input
                type="text"
                placeholder="Search chats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  border: "none",
                  background: "transparent",
                  outline: "none",
                  color: "var(--text-main)",
                  fontSize: 13,
                  width: "100%",
                }}
              />
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 8 }}>
            {filteredThreads.map((t) => {
              const last = t.messages[t.messages.length - 1];
              const isSelected = String(t.partnerId) === String(activePartnerId);
              return (
                <button
                  key={t.roomId}
                  onClick={() => handleSelectThread(t.partnerId)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    border: "1px solid",
                    borderColor: isSelected ? "var(--primary-border)" : "transparent",
                    background: isSelected ? "var(--primary-soft)" : "transparent",
                    borderRadius: 10,
                    padding: "10px 10px",
                    marginBottom: 4,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    cursor: "pointer",
                  }}
                >
                  <Avatar firstName={t.partner?.first_name} lastName={t.partner?.last_name} size={38} seed={t.partnerId} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--text-main)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {t.partner?.first_name} {t.partner?.last_name}
                      </span>
                      {t.hasUnread && (
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--danger)", flexShrink: 0 }} />
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: t.hasUnread ? "var(--text-main)" : "var(--text-muted)", fontWeight: t.hasUnread ? 600 : 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 2 }}>
                      {last ? last.message : "Start conversation"}
                    </div>
                  </div>
                </button>
              );
            })}

            {quickStartAlumni.length > 0 && (
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid var(--border-color)" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", padding: "0 8px 6px" }}>
                  START NEW CHAT
                </div>
                {quickStartAlumni.slice(0, 4).map((a) => (
                  <button
                    key={a.id}
                    onClick={() => handleSelectThread(a.id)}
                    className="btn-ghost"
                    style={{ width: "100%", justifyContent: "flex-start", padding: "7px 8px" }}
                  >
                    <Avatar firstName={a.first_name} lastName={a.last_name} size={28} seed={a.id} />
                    <div style={{ textAlign: "left", minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-main)" }}>
                        {a.first_name} {a.last_name}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {a.company || "CEC Alumni"}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT ACTIVE CHAT THREAD */}
        <div
          className={`messages-thread ${!activePartnerId ? "hidden-mobile" : ""}`}
          style={{ display: "flex", flexDirection: "column", minHeight: 0, background: "var(--card-bg)" }}
        >
          {activeThread ? (
            <>
              {/* Thread Header */}
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border-color)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <button
                    onClick={() => setActivePartnerId(null)}
                    className="btn-ghost"
                    style={{ padding: 4 }}
                    title="All conversations"
                  >
                    <IconArrowLeft size={16} />
                  </button>
                  <Avatar
                    firstName={activeThread.partner?.first_name}
                    lastName={activeThread.partner?.last_name}
                    size={36}
                    seed={activeThread.partnerId}
                  />
                  <div style={{ minWidth: 0 }}>
                    <Link
                      to={`/alumni/${activeThread.partnerId}`}
                      style={{ fontWeight: 700, fontSize: 14, color: "var(--text-main)", display: "flex", alignItems: "center", gap: 5 }}
                    >
                      {activeThread.partner?.first_name} {activeThread.partner?.last_name}
                      <IconCheckVerified size={13} />
                    </Link>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {activeThread.partner?.headline}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={handleIcebreaker}
                    disabled={draftingIcebreaker}
                    className="btn-ai"
                    style={{ padding: "6px 10px", fontSize: 12 }}
                  >
                    <IconSparkles size={13} />
                    {draftingIcebreaker ? "Drafting..." : "AI Icebreaker"}
                  </button>
                  <button onClick={handleDeleteChat} className="btn-danger" style={{ padding: "6px 9px" }} title="Delete thread">
                    <IconTrash size={14} />
                  </button>
                </div>
              </div>

              {/* Messages Feed */}
              <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                {activeThread.messages.length === 0 ? (
                  <div style={{ margin: "auto", textAlign: "center", maxWidth: 320 }}>
                    <p style={{ color: "var(--text-muted)", fontSize: 13.5, marginBottom: 12 }}>
                      No messages with {activeThread.partner?.first_name} yet. Click <strong>AI Icebreaker</strong> to draft a thoughtful opener!
                    </p>
                    <button onClick={handleIcebreaker} className="btn-ai">
                      <IconSparkles size={14} /> Draft AI Icebreaker
                    </button>
                  </div>
                ) : (
                  activeThread.messages.map((msg) => {
                    const isMe = String(msg.sender_id) === String(user?.id);
                    return (
                      <div key={msg.id} className={`message-bubble ${isMe ? "message-mine" : "message-theirs"}`}>
                        <div style={{ whiteSpace: "pre-wrap" }}>{msg.message}</div>
                        <div style={{ fontSize: 10, opacity: 0.72, marginTop: 4, textAlign: isMe ? "right" : "left" }}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {isMe ? " • ✓✓" : ""}
                        </div>
                      </div>
                    );
                  })
                )}

                {partnerTyping && (
                  <div style={{ fontSize: 12, color: "var(--text-muted)", fontStyle: "italic", paddingLeft: 4 }}>
                    {activeThread.partner?.first_name} is typing...
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* AI Smart Replies */}
              {smartReplies.length > 0 && (
                <div style={{ padding: "8px 14px 4px", borderTop: "1px solid var(--border-color)", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "var(--primary)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <IconSparkles size={12} /> Smart Replies:
                  </span>
                  {smartReplies.map((sr, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSend(null, sr)}
                      className="pill-tab"
                      style={{ fontSize: 11.5, padding: "4px 10px" }}
                    >
                      {sr}
                    </button>
                  ))}
                </div>
              )}

              {/* Input Bar */}
              <form
                onSubmit={(e) => handleSend(e)}
                style={{ padding: "10px 14px", borderTop: "1px solid var(--border-color)", display: "flex", gap: 8, alignItems: "center" }}
              >
                <input
                  type="text"
                  className="input-box"
                  placeholder={`Message ${activeThread.partner?.first_name}...`}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  style={{ margin: 0, flex: 1 }}
                />
                <button type="submit" className="btn-primary" disabled={!draft.trim()} style={{ padding: "10px 14px" }}>
                  <IconSend size={15} /> Send
                </button>
              </form>
            </>
          ) : (
            <div style={{ margin: "auto", textAlign: "center", padding: 30, color: "var(--text-muted)" }}>
              Select a conversation or start a new chat from the left panel.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;
