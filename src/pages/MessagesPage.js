// src/pages/MessagesPage.js
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import toast, { Toaster } from "react-hot-toast";
import { io } from "socket.io-client";
import { useAuth } from "../App"; 
import { MessagesSkeleton } from "../components/Skeletons";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const formatChatDateLabel = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const dayKey = d.toDateString();
  if (dayKey === today.toDateString()) return "Today";
  if (dayKey === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatBubbleTimestamp = (dateInput) => {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const datePart = d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  const timePart = d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${datePart} • ${timePart}`;
};

const MessageInput = ({ activeRoom, user, socketRef, onMessageSent }) => {
  const [newMessage, setNewMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);
  const typingTimeoutRef = useRef(null);

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    if (activeRoom && user?.email !== 'alumninetworkplatform@gmail.com' && socketRef.current) {
      socketRef.current.emit("typing", activeRoom.id);

      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current.emit("stopTyping", activeRoom.id);
      }, 2000);
    }
  };

  const sendMessage = async (e) => { 
    e.preventDefault(); 
    if (isSendingRef.current) return;

    const trimmedMessage = newMessage.trim();
    if (!trimmedMessage || !activeRoom) return; 
    
    if (user?.email === 'alumninetworkplatform@gmail.com') {
      toast.error("🔒 Guest accounts cannot send messages.");
      setNewMessage(""); 
      return;
    }

    isSendingRef.current = true;
    setIsSending(true);
    const pendingText = newMessage;
    setNewMessage("");
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.emit("stopTyping", activeRoom.id);
    }
    
    try { 
      const res = await axios.post(`/api/messages/${activeRoom.id}`, { message: pendingText }); 
      onMessageSent(res.data.message); 
    } catch (err) {
      setNewMessage(pendingText);
      toast.error("Failed to send message");
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && (e.repeat || isSendingRef.current)) {
      e.preventDefault();
    }
  };

  return (
    <form onSubmit={sendMessage} style={{ display: "flex", padding: "15px", background: "var(--bg-color)", borderTop: "1px solid var(--border-color)" }}>
      <input
        type="text"
        className="input-box"
        value={newMessage}
        onChange={handleTyping}
        onKeyDown={handleKeyDown}
        placeholder="Type a message..."
        disabled={isSending}
        style={{ flex: 1, borderRadius: "24px", marginBottom: 0 }}
      />
      <button
        type="submit"
        className="btn-primary"
        disabled={isSending || !newMessage.trim()}
        aria-label="Send message"
        style={{ borderRadius: "50%", width: "45px", height: "45px", marginLeft: "10px", padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
      >
        <i className={isSending ? "fas fa-spinner fa-spin" : "fas fa-paper-plane"}></i>
      </button>
    </form>
  );
};

const MessagesPage = () => {
  const { user } = useAuth(); 
  const [isTyping, setIsTyping] = useState(false); 
  const socketRef = useRef(null); 
  
  const [messages, setMessages] = useState([]); 
  const [activeRoom, setActiveRoom] = useState(null); 
  const [chatPartner, setChatPartner] = useState(null); 
  const [inbox, setInbox] = useState([]); 
  const [searchParams] = useSearchParams(); 
  const targetUserId = searchParams.get("userId");
  const [inboxLoading, setInboxLoading] = useState(!targetUserId);
  const [messagesLoading, setMessagesLoading] = useState(Boolean(targetUserId));

  const loadInbox = useCallback(async () => { 
    setInboxLoading(true);
    try { 
      const res = await axios.get("/api/inbox"); 
      setInbox(res.data.rooms || []); 
    } catch (err) { console.error("Failed to load inbox"); }
    finally { setInboxLoading(false); }
  }, []);

  const fetchMessages = useCallback(async (roomId) => { 
    setMessagesLoading(true);
    try { 
      const res = await axios.get(`/api/messages/${roomId}`); 
      setMessages(res.data.messages || []); 
    } catch (err) { console.error(err); }
    finally { setMessagesLoading(false); }
  }, []);

  const startChat = useCallback(async (otherUserId) => { 
    setMessagesLoading(true);
    try { 
      const roomRes = await axios.post(`/api/messages/room/${otherUserId}`); 
      setActiveRoom(roomRes.data.room); 
      setChatPartner(roomRes.data.otherUser); 
      await fetchMessages(roomRes.data.room.id); 
    } catch (err) {
      toast.error("Failed to start chat");
      setMessagesLoading(false);
    } 
  }, [fetchMessages]);

  useEffect(() => {
    if (activeRoom) {
      socketRef.current = io(API_URL);
      const socket = socketRef.current;

      socket.emit("joinRoom", activeRoom.id);
      socket.emit("markAsRead", { roomId: activeRoom.id, userId: user.id });

      socket.on("receiveMessage", (newMsg) => {
        if (newMsg.sender_id !== user.id) {
          setMessages((prevMessages) =>
            prevMessages.some((m) => m.id === newMsg.id)
              ? prevMessages
              : [...prevMessages, newMsg]
          );
          setIsTyping(false);
          socket.emit("markAsRead", { roomId: activeRoom.id, userId: user.id });
        }
      });

      socket.on("userTyping", () => setIsTyping(true));
      socket.on("userStoppedTyping", () => setIsTyping(false));

      socket.on("messagesRead", ({ readerId }) => {
        if (readerId !== user.id) {
          setMessages(prev => prev.map(msg => 
            msg.sender_id === user.id ? { ...msg, read_status: 'read' } : msg
          ));
        }
      });

      return () => {
        socket.disconnect();
        socketRef.current = null;
      };
    }
  }, [activeRoom, user.id]);

  useEffect(() => { 
    if (targetUserId) { startChat(targetUserId); } else { loadInbox(); } 
  }, [targetUserId, startChat, loadInbox]);

  const deleteChat = async () => {
    if(window.confirm("Are you sure you want to permanently delete this entire chat history?")) {
      try {
        await axios.delete(`/api/messages/room/${activeRoom.id}`);
        setActiveRoom(null);
        setChatPartner(null);
        loadInbox();
        toast.success("Chat deleted");
      } catch(err) { toast.error("Failed to delete chat"); }
    }
  };

  const handleNewMessageSent = (newMsg) => {
    if (!newMsg) return;
    setMessages((prev) =>
      prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]
    );
  };

  return (
    <div className="page-container"><Toaster />
      <div className="card" style={{ display: "flex", flexDirection: "column", height: "70vh", padding: 0, overflow: "hidden" }}>
        
        <div style={{ padding: "15px 20px", background: "var(--bg-color)", borderBottom: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 15 }}>
            {activeRoom && <button onClick={() => { setActiveRoom(null); setChatPartner(null); loadInbox(); }} style={{ background: "none", border: "none", color: "var(--primary)", cursor: "pointer", fontSize: "14px", fontWeight: "bold" }}><i className="fas fa-arrow-left"></i> Back</button>}
            <h2 style={{ margin: 0, fontSize: "18px" }}>{chatPartner ? `Chat with ${chatPartner.first_name} ${chatPartner.last_name}` : "Messages Inbox"}</h2>
          </div>
          
          {activeRoom && (
            <button onClick={deleteChat} className="btn-danger" style={{ padding: "6px 12px", fontSize: "13px" }}>
              <i className="fas fa-trash"></i> Delete Chat
            </button>
          )}
        </div>

        <div style={{ flex: 1, padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "10px", background: "var(--card-bg)" }}>
          {!activeRoom ? (
            inboxLoading ? (
              <MessagesSkeleton variant="inbox" />
            ) : inbox.length === 0 ? ( <div style={{ margin: "auto", color: "var(--text-muted)", textAlign: "center" }}><i className="fas fa-inbox fa-3x" style={{ marginBottom: 10 }}></i><p>Your inbox is empty.</p></div> ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {inbox.map((item) => (
                  <div key={item.room.id} onClick={() => startChat(item.otherUser.id)} style={{ display: "flex", alignItems: "center", gap: "15px", padding: "15px", border: "1px solid var(--border-color)", borderRadius: "12px", cursor: "pointer" }}>
                    <div style={{ width: 45, height: 45, background: "var(--primary)", color: "white", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "18px", fontWeight: "bold" }}>{item.otherUser.first_name[0]}</div>
                    <div>
                       <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>{item.otherUser.first_name} {item.otherUser.last_name}{item.hasUnread && <span style={{ width: "8px", height: "8px", background: "#ef4444", borderRadius: "50%", display: "inline-block" }}></span>}</h4>
                       <p style={{ margin: 0, fontSize: "13px", color: item.hasUnread ? "#ef4444" : "var(--text-muted)", fontWeight: item.hasUnread ? "bold" : "normal" }}>{item.hasUnread ? "New message!" : "Click to open chat"}</p>
                     </div>
                  </div>
                ))}
              </div>
            )
          ) : messagesLoading ? (
            <MessagesSkeleton variant="chat" />
          ) : messages.length === 0 ? ( <div style={{ margin: "auto", color: "var(--text-muted)", textAlign: "center" }}><i className="fas fa-comments fa-3x" style={{ marginBottom: 10 }}></i><p>No messages yet. Say hi! 👋</p></div> ) : (
            messages.map((msg, idx) => {
              const isMe = msg.sender_id === user.id;
              const currentDay = msg.created_at ? new Date(msg.created_at).toDateString() : "";
              const prevDay = idx > 0 && messages[idx - 1]?.created_at
                ? new Date(messages[idx - 1].created_at).toDateString()
                : "";
              const showDateDivider = currentDay && currentDay !== prevDay;
              const dateLabel = showDateDivider ? formatChatDateLabel(msg.created_at) : "";

              return (
                <React.Fragment key={msg.id}>
                  {showDateDivider && dateLabel && (
                    <div className="chat-date-divider">
                      <span className="chat-date-pill">{dateLabel}</span>
                    </div>
                  )}
                  <div className={isMe ? 'message-bubble message-mine' : 'message-bubble message-theirs'}>
                    <div>{msg.message}</div>
                    
                    <div style={{ 
                      fontSize: "10px", opacity: 0.8, marginTop: "5px", display: "flex", 
                      justifyContent: isMe ? "flex-end" : "flex-start", alignItems: "center", gap: "6px" 
                    }}>
                      <span>{formatBubbleTimestamp(msg.created_at)}</span>
                      
                      {isMe && (
                        <span style={{ fontSize: "11px", color: msg.read_status === 'read' ? "var(--accent)" : "inherit" }}>
                          {msg.read_status === 'read' ? (
                            <i className="fas fa-check-double"></i>
                          ) : msg.read_status === 'delivered' ? (
                            <i className="fas fa-check-double"></i>
                          ) : (
                            <i className="fas fa-check"></i>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              );
            })
          )}
        </div>

        {activeRoom && (
          <>
            {isTyping && chatPartner && (
              <div style={{ padding: "0 20px 10px", fontSize: "12px", color: "var(--text-muted)", fontStyle: "italic" }}>
                {chatPartner.first_name} is typing...
              </div>
            )}
            
            <MessageInput 
              activeRoom={activeRoom} 
              user={user} 
              socketRef={socketRef} 
              onMessageSent={handleNewMessageSent} 
            />
          </>
        )}
      </div>
    </div>
  );
};

export default MessagesPage;
