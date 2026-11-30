import api from "./axios";

export const getAdminDashboard = () =>
  api.get("/dashboard/admin").then((response) => response.data.data);

export const getSellerDashboard = () =>
  api.get("/dashboard/seller").then((response) => response.data.data);
