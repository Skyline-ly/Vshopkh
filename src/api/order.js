import api from "./axios";

export const createOrderFromCart = (payload = {}) =>
  api.post("/order/from-cart", payload).then((r) => r.data);

export const checkOrderPayment = (orderId) =>
  api.get(`/order/${orderId}/check-payment`).then((r) => r.data);
