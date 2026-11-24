import api from "./axios";

export const createOrder = (payload) =>
  api.post("/order/create", payload).then((r) => r.data);

export const getMyOrders = (params) =>
  api.get("/order/my-orders", { params }).then((r) => r.data);

export const cancelMyOrder = (id, reason) =>
  api.patch(`/order/${id}/cancel`, { reason }).then((r) => r.data);

export const getSellerOrders = (params) =>
  api.get("/order/seller-orders", { params }).then((r) => r.data);

export const updateOrderStatus = (id, payload) =>
  api.patch(`/order/${id}/status`, payload).then((r) => r.data);

export const getAdminOrders = (params) =>
  api.get("/order/admin-orders", { params }).then((r) => r.data);

export const adminCancelOrder = (id, reason) =>
  api.patch(`/order/admin/${id}/cancel`, { reason }).then((r) => r.data);

export const createPayWayPayment = (orderId) =>
  api.post(`/payment/payway/${orderId}`).then((r) => r.data);

export const checkPayWayPaymentStatus = (tran_id) =>
  api.post("/payment/payway/check-status", { tran_id }).then((r) => r.data);

export const getAdminPayments = (params) =>
  api.get("/payment/admin-payments", { params }).then((r) => r.data);
