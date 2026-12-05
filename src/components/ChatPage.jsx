
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { ArrowLeft, Search, Send } from "lucide-react";
import { useAuth } from "../context/auth";
import LoadingSpinner from "./LoadingSpinner";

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

function formatRelativeTime(value) {
  if (!value) return "";
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "";

  const minutes = Math.floor(Math.max(0, Date.now() - timestamp) / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 10080) return `${Math.floor(minutes / 1440)}d`;
  return new Date(timestamp).toLocaleDateString();
}

function formatConversationDate(value) {
  if (!value) return "";
  const timestamp = new Date(value);
  if (Number.isNaN(timestamp.getTime())) return "";

  return timestamp.toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ChatPage() {
  const { user } = useAuth();
  const isCustomer = user?.role === "customer";
  const isSeller = user?.role === "seller";
  const isSplitChat = isCustomer || isSeller;
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);

  const socketRef = useRef(null);
  const messagesRef = useRef(null);

  const sellerIdParam = searchParams.get("sellerId");
  const productIdParam = searchParams.get("productId");

  // Fetch conversations
  const {
    data: convosRes,
    isLoading: convosLoading,
  } = useQuery({
    queryKey: ["chat-conversations"],
    queryFn: getMyConversations,
  });

  const conversations = convosRes?.data || [];

  // Socket connection
  useEffect(() => {
    const socket = io(SOCKET_URL, {
      withCredentials: true,
    });

    socketRef.current = socket;

    socket.on("new_message", (incoming) => {
      setMessages((prev) =>
        prev.some((m) => m._id === incoming._id)
          ? prev
          : [...prev, incoming]
      );

      qc.invalidateQueries({
        queryKey: ["chat-conversations"],
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [qc]);

  // Start conversation from product page
  useEffect(() => {
    if (!sellerIdParam || user?.role !== "customer") return;

    let cancelled = false;

    const createConversation = async () => {
      try {
        const res = await startConversation(
          sellerIdParam,
          productIdParam
        );

        if (cancelled || !res?.data?._id) return;

        setActiveId(res.data._id);

        qc.invalidateQueries({
          queryKey: ["chat-conversations"],
        });

        setSearchParams({}, { replace: true });
      } catch (error) {
        console.error("Unable to start conversation:", error);
      }
    };

    createConversation();

    return () => {
      cancelled = true;
    };
  }, [
    sellerIdParam,
    productIdParam,
    user?.role,
    qc,
    setSearchParams,
  ]);

  // Load messages when a conversation is selected
  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }

    let cancelled = false;

    const loadMessages = async () => {
      try {
        const res = await getConversationMessages(activeId);

        if (!cancelled) {
          setMessages(res?.data || []);

          qc.invalidateQueries({
            queryKey: ["chat-conversations"],
          });
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Unable to load messages:", error);
        }
      }
    };

    loadMessages();

    const socket = socketRef.current;

    socket?.emit("join_conversation", activeId);

    return () => {
      cancelled = true;
      socket?.emit("leave_conversation", activeId);
    };
  }, [activeId, qc]);

  // Scroll to latest message
  useEffect(() => {
    const container = messagesRef.current;

    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  // Send message
  const handleSend = async (e) => {
    e.preventDefault();

    const messageText = text.trim();

    if (!messageText || !activeId || sending) return;

    try {
      setSending(true);

      const res = await sendChatMessage(activeId, messageText);

      if (res?.data) {
        setMessages((prev) =>
          prev.some((m) => m._id === res.data._id)
            ? prev
            : [...prev, res.data]
        );
      }

      setText("");

      qc.invalidateQueries({
        queryKey: ["chat-conversations"],
      });
    } catch (error) {
      console.error("Unable to send message:", error);
    } finally {
      setSending(false);
    }
  };

  // Return to account list
  const handleBack = () => {
    setActiveId(null);
    setMessages([]);
    setText("");
  };

  // Current conversation
  const activeConvo = conversations.find(
    (c) => c._id === activeId
  );

  const myId = String(user?._id || user?.id || "");

  // Search conversations
  const filteredConversations = conversations.filter((c) => {
    const other =
      user?.role === "seller" ? c.customer : c.seller;

    return (other?.username || "User")
      .toLowerCase()
      .includes(search.toLowerCase());
  });

  return (
    <div
      className={`chat-shell${!activeId ? " chat-shell--inbox" : ""}${
        activeId ? " chat-shell--active" : ""
      }${isSplitChat ? " chat-shell--split" : ""}${
        isCustomer ? " chat-shell--customer" : ""
      }${isSeller ? " chat-shell--seller" : ""}`}
    >
      {(isSplitChat || !activeId) && (
        <section className="chat-inbox">
          <div className="chat-inbox-header">
            <div className="chat-inbox-heading">
              <h2>{isCustomer ? "Chats" : "Messages"}</h2>
            </div>
            {!isCustomer && <p>Your customer conversations</p>}

            <div className="chat-search">
              <Search size={19} aria-hidden="true" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search conversations"
              />
            </div>
          </div>

          <div className="chat-convo-list">
            {!isSplitChat &&
              !convosLoading &&
              filteredConversations.length > 0 && (
                <div className="chat-convo-table-head" aria-hidden="true">
                  <span>Contact</span>
                  <span>Last message</span>
                  <span>Unread</span>
                </div>
              )}

            {convosLoading ? (
              <LoadingSpinner compact label="Loading conversations" />
            ) : filteredConversations.length === 0 ? (
              <div className="chat-empty-list">
                <div className="chat-empty-icon">
                  <Search size={28} />
                </div>
                <h3>
                  {search ? "No conversations found" : "No messages yet"}
                </h3>
                <p>
                  {search
                    ? "Try searching with another name."
                    : user?.role === "seller"
                      ? "Customer messages will appear here."
                      : "Start a conversation with a seller from a product page."}
                </p>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const other =
                  user?.role === "seller" ? c.customer : c.seller;
                const unread =
                  user?.role === "seller"
                    ? c.sellerUnread
                    : c.customerUnread;
                const username = other?.username || "User";

                return (
                  <button
                    key={c._id}
                    type="button"
                    className={`chat-convo-item${
                      c._id === activeId ? " is-active" : ""
                    }`}
                    aria-pressed={c._id === activeId}
                    onClick={() => {
                      setMessages([]);
                      setActiveId(c._id);
                    }}
                  >
                    <div className="chat-convo-person">
                      {!isSplitChat && (
                        <div className="chat-convo-avatar">
                          {username.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <strong>{username}</strong>
                      {isSplitChat && (
                        <time className="chat-convo-time">
                          {formatRelativeTime(c.lastMessageAt)}
                        </time>
                      )}
                    </div>
                    <div className="chat-convo-preview">
                      {c.lastMessage || "No messages yet"}
                    </div>
                    <div className="chat-convo-unread">
                      {unread > 0 && (
                        <span
                          className="chat-unread-badge"
                          aria-label={`${unread} unread message${
                            unread === 1 ? "" : "s"
                          }`}
                        >
                          {isSplitChat && unread === 1 ? "" : unread}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>
      )}

      {activeId ? (
        activeConvo ? (
          <section className="chat-window">
            <header className="chat-main-header">
              <button
                type="button"
                className="chat-back-button"
                onClick={handleBack}
                aria-label="Back to conversations"
              >
                <ArrowLeft size={21} />
              </button>
              <div className="chat-header-avatar">
                {(user?.role === "seller"
                  ? activeConvo.customer?.username
                  : activeConvo.seller?.username
                )?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="chat-main-title">
                <strong>
                  {user?.role === "seller"
                    ? activeConvo.customer?.username
                    : activeConvo.seller?.username}
                </strong>
                <span className="chat-conversation-role">
                  {isSplitChat
                    ? formatConversationDate(
                        activeConvo.lastMessageAt || activeConvo.updatedAt
                      )
                    : "Customer conversation"}
                </span>
                {activeConvo.product?.name && (
                  <span className="chat-product-tag">
                    Re: {activeConvo.product.name}
                  </span>
                )}
              </div>
              {isSplitChat && (
                <span className="chat-mode-label">Text only</span>
              )}
            </header>

            <div className="chat-messages" ref={messagesRef}>
              {isSplitChat && messages.length > 0 && (
                <div className="chat-date-separator">
                  {formatConversationDate(messages[0].createdAt)}
                </div>
              )}
              {messages.map((m) => {
                const isMine =
                  String(m.sender?._id || m.sender) === myId;

                return (
                  <div
                    key={m._id}
                    className={`chat-bubble-row ${
                      isMine ? "mine" : "theirs"
                    }`}
                  >
                    <div className="chat-bubble">
                      <div className="chat-bubble-text">{m.text}</div>
                      <div className="chat-bubble-time">
                        {new Date(m.createdAt).toLocaleTimeString(
                          [],
                          isSplitChat
                            ? { hour: "numeric", minute: "2-digit" }
                            : { hour: "2-digit", minute: "2-digit" }
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form className="chat-input-bar" onSubmit={handleSend}>
              <input
                type="text"
                placeholder={isSplitChat ? "Aa" : "Type a message..."}
                aria-label="Type a message"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                aria-label="Send message"
              >
                <Send size={19} />
              </button>
            </form>
          </section>
        ) : (
          <LoadingSpinner compact label="Loading conversation" />
        )
      ) : (
        isCustomer && (
          <section className="chat-empty-conversation">
            <p>Select a conversation to view messages.</p>
          </section>
        )
      )}
    </div>
  );
}
