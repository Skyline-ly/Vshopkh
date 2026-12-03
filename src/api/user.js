import api from "./axios";

export const getPublicSellerProfile = (sellerId) =>
  api.get(`/user/public-sellers/${sellerId}`).then((r) => r.data);
