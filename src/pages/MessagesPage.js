// src/pages/MessagesPage.js
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { useAuth } from "../App";
import { Avatar, IconArrowLeft, IconSend, IconSparkles, IconTrash } from "../components/Icons";
import { draftIcebreakerMessage } from "../utils/connectAi";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const MessageInput = ({ activeRoom, chatPartner, user, socketRef, onMessageSent, initialDraft = "" }) => {
  const [newMessage, setNewMessage] = useState(initialDraft);
  const [draftingAI, setDraftingAI] = useState(false);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    if (initialDraft) setNewMessage(initialDraft);
  }, [initialDraft]);

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    if (activeRoom && user?.email !== "alumninetworkplatform@gmail.com" && socketRef.current) {
      socketRef.current.emit("typing", activeRoom.id);

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current.emit("stopTyping", activeRoom.id);
      }, 2000);
    }
  };

  const handleIcebreaker = async () => {
    if (!chatPartner) return;
    setDraftingAI(true);
    try {
      let enrichedPartner = chatPartner;
      try {
        const res = await axios.get(`/api/users/${chatPartner.id}`);
        if (res.data?.user) enrichedPartner = res.data.user;
      } catch {}
      const msg = await draftIcebreakerMessage(enrichedPartner, user);
      setNewMessage(msg);
      toast.success("AI Icebreaker drafted into input!");
    } finally {
      setDraftingAI(false);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeRoom) return;

    if (user?.email === "alumninetworkplatform@gmail.com") {
      toast.error("🔒 Guest accounts cannot send messages.");
      setNewMessage("");
      return;
    }

    try {
      const res = await axios.post(`/api/messages/${activeRoom.id}`, { message: newMessage });
      onMessageSent(res.data.message);
      setNewMessage("");
    } catch (err) {
      toast.error("Failed to send message");
    }
  };

  return (
    <form
      onSubmit={sendMessage}
      style={{
        display: "flex",
        gap: 8,
        padding: "12px 14px",
        background: "var(--card-bg)",
        borderTop: "1px solid var(--border-color)",
        alignItems: "center",
      }}
    >
      <button
        type="button"
        onClick={handleIcebreaker}
        disabled={draftingAI}
        className="btn-ai"
        title="Draft an AI Icebreaker using recipient profile"
        style={{ padding: "8px 10px", flexShrink: 0 }}
      >
        <IconSparkles size={14} />
        <span>{draftingAI ? "Drafting..." : "AI Icebreaker"}</span>
      </button>
      <input
        type="text"
        className="input-box"
        value={newMessage}
        onChange={handleTyping}
        placeholder="Type a message..."
        style={{ flex: 1, margin: 0 }}
      />
      <button type="submit" className="btn-primary" disabled={!newMessage.trim()} style={{ padding: "9px 14px" }}>
        <IconSend size={15} />
      </button>
    </form>
  );
};

const MessagesPage = () => {
  const { user } = useAuth();
  const [isTyping, setIsTyping] = useState(false);
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [chatPartner, setChatPartner] = useState(null);
  const [inbox, setInbox] = useState([]);
  const [searchParams] = useSearchParams();
  const targetUserId = searchParams.get("userId");
  const initialDraft = searchParams.get("draft") || "";

  const loadInbox = useCallback(async () => {
    try {
      const res = await axios.get("/api/inbox");
      setInbox(res.data.rooms || []);
    } catch (err) {
      console.error("Failed to load inbox");
    }
  }, []);

  const fetchMessages = useCallback(async (roomId) => {
    try {
      const res = await axios.get(`/api/messages/${roomId}`);
      setMessages(res.data.messages || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const startChat = useCallback(
    async (otherUserId) => {
      try {
        const roomRes = await axios.post(`/api/messages/room/${otherUserId}`);
        setActiveRoom(roomRes.data.room);
        setChatPartner(roomRes.data.otherUser);
        fetchMessages(roomRes.data.room.id);
      } catch (err) {
        toast.error("Failed to start chat");
      }
    },
    [fetchMessages]
  );

  useEffect(() => {
    if (activeRoom) {
      socketRef.current = io(API_URL);
      const socket = socketRef.current;

      socket.emit("joinRoom", activeRoom.id);
      socket.emit("markAsRead", { roomId: activeRoom.id, userId: user.id });

      socket.on("receiveMessage", (newMsg) => {
        if (newMsg.sender_id !== user.id) {
          setMessages((prevMessages) => [...prevMessages, newMsg]);
          setIsTyping(false);
          socket.emit("markAsRead", { roomId: activeRoom.id, userId: user.id });
        }
      });

      socket.on("userTyping", () => setIsTyping(true));
      socket.on("userStoppedTyping", () => setIsTyping(false));

      socket.on("messagesRead", ({ readerId }) => {
        if (readerId !== user.id) {
          setMessages((prev) =>
            prev.map((msg) => (msg.sender_id === user.id ? { ...msg, read_status: "read" } : msg))
          );
        }
      });

      return () => {
        socket.disconnect();
        socketRef.current = null;
      };
    }
  }, [activeRoom, user.id]);

  useEffect(() => {
    loadInbox();
    if (targetUserId) {
      startChat(targetUserId);
    }
  }, [targetUserId, startChat, loadInbox]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isTyping]);

  const deleteChat = async () => {
    if (window.confirm("Are you sure you want to permanently delete this entire chat history?")) {
      try {
        await axios.delete(`/api/messages/room/${activeRoom.id}`);
        setActiveRoom(null);
        setChatPartner(null);
        loadInbox();
        toast.success("Chat deleted");
      } catch (err) {
        toast.error("Failed to delete chat");
      }
    }
  };

  const handleNewMessageSent = (newMsg) => {
    setMessages((prev) => [...prev, newMsg]);
  };

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <h1 style={{ margin: 0, fontSize: 21, fontWeight: 800 }}>Messages Inbox</h1>
        <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--text-muted)" }}>
          Real-time messaging with AI Icebreaker drafting
        </p>
      </div>

      <div className="messages-shell">
        {/* LEFT INBOX LIST */}
        <div
          className={`messages-sidebar ${activeRoom ? "hidden-mobile" : ""}`}
          style={{
            borderRight: "1px solid var(--border-color)",
            display: "flex",
            flexDirection: "column",
            background: "var(--card-bg)",
            overflowY: "auto",
            padding: 10,
          }}
        >
          {inbox.length === 0 ? (
            <div style={{ margin: "auto", textAlign: "center", color: "var(--text-muted)", fontSize: 13, padding: 20 }}>
              Your inbox is empty. Visit the Alumni Directory to start a conversation!
            </div>
          ) : (
            inbox.map((item) => {
              if (!item.otherUser) return null;
              const isSelected = chatPartner && String(chatPartner.id) === String(item.otherUser.id);
              return (
                <button
                  key={item.room.id}
                  onClick={() => startChat(item.otherUser.id)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    border: "1px solid",
                    borderColor: isSelected ? "var(--primary-border)" : "transparent",
                    background: isSelected ? "var(--primary-soft)" : "transparent",
                    borderRadius: 10,
                    padding: 10,
                    marginBottom: 4,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    cursor: "pointer",
                  }}
                >
                  <Avatar firstName={item.otherUser.first_name} lastName={item.otherUser.last_name} size={38} seed={item.otherUser.id} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: 13.5, color: "var(--text-main)" }}>
                        {item.otherUser.first_name} {item.otherUser.last_name}
                      </strong>
                      {item.hasUnread && (
                        <span style={{ width: 8, height: 8, background: "var(--danger)", borderRadius: "50%" }} />
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: item.hasUnread ? "var(--danger)" : "var(--text-muted)", fontWeight: item.hasUnread ? 600 : 400 }}>
                      {item.hasUnread ? "New message" : "Open conversation"}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* RIGHT THREAD */}
        <div
          className={`messages-thread ${!activeRoom ? "hidden-mobile" : ""}`}
          style={{ display: "flex", flexDirection: "column", minHeight: 0, background: "var(--card-bg)" }}
        >
          {activeRoom && chatPartner ? (
            <>
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid var(--border-color)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button
                    onClick={() => {
                      setActiveRoom(null);
                      setChatPartner(null);
                      loadInbox();
                    }}
                    className="btn-ghost"
                    style={{ padding: 4 }}
                  >
                    <IconArrowLeft size={16} />
                  </button>
                  <Avatar firstName={chatPartner.first_name} lastName={chatPartner.last_name} size={34} seed={chatPartner.id} />
                  <strong style={{ fontSize: 14.5 }}>
                    {chatPartner.first_name} {chatPartner.last_name}
                  </strong>
                </div>

                <button onClick={deleteChat} className="btn-danger" style={{ padding: "6px 10px", fontSize: 12 }}>
                  <IconTrash size={13} /> Delete Chat
                </button>
              </div>

              <div style={{ flex: 1, padding: 16, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
                {messages.length === 0 ? (
                  <div style={{ margin: "auto", color: "var(--text-muted)", textAlign: "center", fontSize: 13.5 }}>
                    No messages yet. Click <strong>AI Icebreaker</strong> below or say hi!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender_id === user.id;
                    return (
                      <div key={msg.id} className={isMe ? "message-bubble message-mine" : "message-bubble message-theirs"}>
                        <div style={{ whiteSpace: "pre-wrap" }}>{msg.message}</div>
                        <div style={{ fontSize: 10, opacity: 0.78, marginTop: 4, textAlign: isMe ? "right" : "left" }}>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          {isMe && (msg.read_status === "read" ? " • Read" : " • Sent")}
                        </div>
                      </div>
                    );
                  })
                )}
                {isTyping && (
                  <div style={{ fontSize: 12, color: "var(--text-muted)", fontStyle: "italic" }}>
                    {chatPartner.first_name} is typing...
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <MessageInput
                activeRoom={activeRoom}
                chatPartner={chatPartner}
                user={user}
                socketRef={socketRef}
                onMessageSent={handleNewMessageSent}
                initialDraft={initialDraft}
              />
            </>
          ) : (
            <div style={{ margin: "auto", textAlign: "center", color: "var(--text-muted)", padding: 24, fontSize: 14 }}>
              Select a conversation from the left panel to read or reply.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessagesPage;
