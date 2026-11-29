import api from "./axios";

export const createOrderFromCart = (payload) =>
  api.post("/order/from-cart", payload).then((r) => r.data);

export const getMyOrders = (params) =>
  api.get("/order/my-orders", { params }).then((r) => r.data);

export const cancelMyOrder = (orderId) =>
  api.patch(`/order/${orderId}/cancel`).then((r) => r.data);

export const getSellerOrders = (params) =>
  api.get("/order/seller-orders", { params }).then((r) => r.data);

export const updateOrderStatus = (orderId, formDataOrPayload) =>
  api.patch(`/order/${orderId}/status`, formDataOrPayload).then((r) => r.data);

export const getAdminOrders = (params) =>
  api.get("/order/admin-orders", { params }).then((r) => r.data);

export const adminCancelOrder = (orderId) =>
  api.patch(`/order/admin/${orderId}/cancel`).then((r) => r.data);

export const generateKhqrPayment = (orderId) =>
  api.post(`/payment/khqr/${orderId}`).then((r) => r.data);

export const checkKhqrPayment = (orderId) =>
  api.get(`/payment/khqr/${orderId}/check`).then((r) => r.data);

export const getAllPaymentsAdmin = (params) =>
  api.get("/payment/admin-payments", { params }).then((r) => r.data);

export const markCustomerRefunded = (orderId) =>
  api.patch(`/payment/admin/${orderId}/refund`).then((r) => r.data);

export const markSellerPaid = (orderId) =>
  api.patch(`/payment/admin/${orderId}/payout`).then((r) => r.data);
