import api from "./axios";

export const getMyWishlist = () =>
  api.get("/wishlist").then((res) => res.data);

export const toggleWishlist = (productId) =>
  api.post("/wishlist/toggle", { productId }).then((res) => res.data);

export const removeFromWishlist = (productId) =>
  api.delete(`/wishlist/item/${productId}`).then((res) => res.data);
