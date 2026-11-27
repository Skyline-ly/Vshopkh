import api from "./axios";

export const startConversation = (sellerId, productId) =>
  api.post("/chat/start", { sellerId, productId }).then((r) => r.data);

export const getMyConversations = () =>
  api.get("/chat/conversations").then((r) => r.data);

export const getConversationMessages = (conversationId) =>
  api.get(`/chat/conversations/${conversationId}/messages`).then((r) => r.data);

export const sendChatMessage = (conversationId, text, productRef) =>
  api
    .post(`/chat/conversations/${conversationId}/messages`, {
      text,
      productRef,
    })
    .then((r) => r.data);
