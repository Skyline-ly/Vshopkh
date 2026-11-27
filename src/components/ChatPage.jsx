import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { useAuth } from "../context/auth";
import {
  startConversation,
  getMyConversations,
  getConversationMessages,
  sendChatMessage,
} from "../api/chat";
import "../styles/chat.css";

const SOCKET_URL =
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
  "http://localhost:3000";

export default function ChatPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  const sellerIdParam = searchParams.get("sellerId");
  const productIdParam = searchParams.get("productId");

  const { data: convosRes, isLoading: convosLoading } = useQuery({
    queryKey: ["chat-conversations"],
    queryFn: getMyConversations,
  });

  const conversations = convosRes?.data || [];

  // 1. Connect Socket.IO once
  useEffect(() => {
    const socket = io(SOCKET_URL, { withCredentials: true });
    socketRef.current = socket;

    socket.on("new_message", (incoming) => {
      setMessages((prev) =>
        prev.some((m) => m._id === incoming._id) ? prev : [...prev, incoming]
      );
      qc.invalidateQueries({ queryKey: ["chat-conversations"] });
    });

    return () => {
      socket.disconnect();
    };
  }, [qc]);

  // 2. If customer navigated from ProductDetail (?sellerId=...), open/create thread
  useEffect(() => {
    if (!sellerIdParam || user?.role !== "customer") return;

    startConversation(sellerIdParam, productIdParam)
      .then((res) => {
        if (res?.data?._id) {
          setActiveId(res.data._id);
          qc.invalidateQueries({ queryKey: ["chat-conversations"] });
          setSearchParams({}, { replace: true });
        }
      })
      .catch(() => {});
  }, [sellerIdParam, productIdParam, user?.role, qc, setSearchParams]);

  // 3. Default to first conversation if none selected
  useEffect(() => {
    if (!activeId && conversations.length > 0 && !sellerIdParam) {
      setActiveId(conversations[0]._id);
    }
  }, [conversations, activeId, sellerIdParam]);

  // 4. Load message history & join Socket.IO room when activeId changes
  useEffect(() => {
    if (!activeId) return;

    getConversationMessages(activeId)
      .then((res) => {
        setMessages(res?.data || []);
        qc.invalidateQueries({ queryKey: ["chat-conversations"] });
      })
      .catch(() => {});

    const socket = socketRef.current;
    socket?.emit("join_conversation", activeId);

    return () => {
      socket?.emit("leave_conversation", activeId);
    };
  }, [activeId, qc]);

  // 5. Auto-scroll to newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeId || sending) return;

    try {
      setSending(true);
      const res = await sendChatMessage(activeId, text.trim());
      if (res?.data) {
        setMessages((prev) =>
          prev.some((m) => m._id === res.data._id) ? prev : [...prev, res.data]
        );
      }
      setText("");
      qc.invalidateQueries({ queryKey: ["chat-conversations"] });
    } finally {
      setSending(false);
    }
  };

  const activeConvo = conversations.find((c) => c._id === activeId);
  const myId = String(user?._id || user?.id || "");

  return (
    <div className="chat-shell">
      {/* Left Sidebar: Conversations */}
      <aside className="chat-sidebar">
        <div className="chat-sidebar-header">
          <h3>Messages</h3>
        </div>

        {convosLoading ? (
          <p className="chat-muted">Loading chats…</p>
        ) : conversations.length === 0 ? (
          <p className="chat-muted">
            {user?.role === "seller"
              ? "No customer messages yet."
              : "Click 'Chat with Seller' on any product to start messaging."}
          </p>
        ) : (
          <div className="chat-convo-list">
            {conversations.map((c) => {
              const other =
                user?.role === "seller" ? c.customer : c.seller;
              const unread =
                user?.role === "seller" ? c.sellerUnread : c.customerUnread;

              return (
                <button
                  key={c._id}
                  type="button"
                  className={`chat-convo-item ${
                    activeId === c._id ? "active" : ""
                  }`}
                  onClick={() => setActiveId(c._id)}
                >
                  <div className="chat-convo-top">
                    <strong>{other?.username || "User"}</strong>
                    {unread > 0 && (
                      <span className="chat-unread-badge">{unread}</span>
                    )}
                  </div>
                  <div className="chat-convo-preview">
                    {c.lastMessage || "No messages yet"}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </aside>

      {/* Right Pane: Active Thread */}
      <section className="chat-main">
        {!activeConvo ? (
          <div className="chat-empty">
            Select a conversation to start chatting
          </div>
        ) : (
          <>
            <header className="chat-main-header">
              <div>
                <strong>
                  {user?.role === "seller"
                    ? activeConvo.customer?.username
                    : activeConvo.seller?.username}
                </strong>
                {activeConvo.product?.name && (
                  <span className="chat-product-tag">
                    Re: {activeConvo.product.name}
                  </span>
                )}
              </div>
            </header>

            <div className="chat-messages">
              {messages.map((m) => {
                const isMine =
                  String(m.sender?._id || m.sender) === myId;
                return (
                  <div
                    key={m._id}
                    className={`chat-bubble-row ${isMine ? "mine" : "theirs"}`}
                  >
                    <div className="chat-bubble">
                      <div className="chat-bubble-text">{m.text}</div>
                      <div className="chat-bubble-time">
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form className="chat-input-bar" onSubmit={handleSend}>
              <input
                type="text"
                placeholder="Type a message…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button type="submit" disabled={sending || !text.trim()}>
                {sending ? "Sending…" : "Send"}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
