
import api from "./axios";

export const applyToSeller = (formData) => {
  return api.post("/user/sellerApply", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const getAllUsers = (params = {}) => {
  return api.get("/user/getAllUser", { params });
};

export const getSellerApplication = (id) => {
  return api.get(`/user/${id}`);
};

export const approveSeller = (id) => {
  return api.post(`/user/${id}/approve`);
};

export const rejectSeller = (id, reason) => {
  return api.post(`/user/${id}/reject`, { reason });
};

export const suspendSeller = (id, reason) => {
  return api.patch(`/user/${id}/suspend`, { reason });
};

export const getMyProfile = () => {
  return api.get("/user/me");
};



// Create category
export const createCategory = (formData) => {
  return api.post("/category/create", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// Get all categories
export const getAllCategory = (params = {}) => {
  return api.get("/category/getAllCategory", { params });
};

// Update category
export const updateCategory = (id, formData) => {
  return api.put(`/category/${id}/update`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// Get category details (user)
export const userGetCategory = (id) => {
  return api.get(`/category/${id}`);
};

// Get category details (admin)
export const adminGetCategory = (id) => {
  return api.get(`/category/admin/${id}`);
};

// Soft delete category
export const softDeleteCategory = (id) => {
  return api.patch(`/category/${id}/soft-delete`);
};

// Restore category
export const restoreCategory = (id) => {
  return api.patch(`/category/${id}/restore`);
};

// Permanent delete category
export const hardDeleteCategory = (id) => {
  return api.post(`/category/${id}/delete`);
};
