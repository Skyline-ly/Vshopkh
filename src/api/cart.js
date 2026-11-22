import api from "./axios";

export const getMyCart = () => api.get("/cart").then((r) => r.data);

export const addToCart = (payload) =>
  api.post("/cart/add", payload).then((r) => r.data);

export const updateCartItem = (itemId, quantity) =>
  api.patch(`/cart/item/${itemId}`, { quantity }).then((r) => r.data);

export const removeFromCart = (itemId) =>
  api.delete(`/cart/item/${itemId}`).then((r) => r.data);

export const clearCart = () => api.delete("/cart/clear").then((r) => r.data);
