
import api from "./axios";

// ==========================================
// USER & SELLER APIs
// ==========================================

export const applyToSeller = (formData) =>
  api.post("/user/sellerApply", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const getAllUsers = (params = {}) =>
  api.get("/user/getAllUser", { params });

export const getSellerApplication = (id) =>
  api.get(`/user/${id}`);

export const approveSeller = (id) =>
  api.post(`/user/${id}/approve`);

export const rejectSeller = (id, reason) =>
  api.post(`/user/${id}/reject`, { reason });

export const suspendSeller = (id, reason) =>
  api.patch(`/user/${id}/suspend`, { reason });

export const getMyProfile = () =>
  api.get("/user/me");


// ==========================================
// CATEGORY APIs
// ==========================================

export const createCategory = (formData) =>
  api.post("/category/create", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const getAllCategory = (params = {}) =>
  api.get("/category/getAllCategory", { params });

export const updateCategory = (id, formData) =>
  api.put(`/category/${id}/update`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const userGetCategory = (id) =>
  api.get(`/category/${id}`);

export const adminGetCategory = (id) =>
  api.get(`/category/admin/${id}`);

export const softDeleteCategory = (id) =>
  api.patch(`/category/${id}/soft-delete`);

export const restoreCategory = (id) =>
  api.patch(`/category/${id}/restore`);

export const hardDeleteCategory = (id) =>
  api.post(`/category/${id}/delete`);


// ==========================================
// ATTRIBUTE APIs
// ==========================================

export const createAttribute = (data) =>
  api.post("/attribute/create", data);

export const getAttributes = (params = {}) =>
  api.get("/attribute", { params });

export const getAttributeById = (id) =>
  api.get(`/attribute/${id}`);

export const updateAttribute = (id, data) =>
  api.put(`/attribute/update/${id}`, data);

export const softDeleteAttribute = (id) =>
  api.delete(`/attribute/delete/${id}`);

export const restoreAttribute = (id) =>
  api.patch(`/attribute/restore/${id}`);


// ==========================================
// PRODUCT TYPE APIs
// ==========================================

export const createProductType = (formData) =>
  api.post("/product-type/create", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const getProductTypes = (params = {}) =>
  api.get("/product-type", { params });

export const getProductTypeById = (id) =>
  api.get(`/product-type/${id}`);

export const updateProductType = (id, formData) =>
  api.put(`/product-type/update/${id}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const softDeleteProductType = (id) =>
  api.delete(`/product-type/delete/${id}`);

export const restoreProductType = (id) =>
  api.patch(`/product-type/restore/${id}`);


// ==========================================
// PRODUCT APIs
// ==========================================

// Seller Product Management

export const createProduct = (data) =>
  api.post("/product/create", data);

export const getMyProducts = (params = {}) =>
  api.get("/product/my-products", { params });

export const getProduct = (productId) =>
  api.get(`/product/${productId}`);

export const updateProduct = (productId, data) =>
  api.put(`/product/${productId}`, data);

export const deleteProduct = (productId) =>
  api.delete(`/product/${productId}`);

export const submitProduct = (productId) =>
  api.patch(`/product/${productId}/submit`);


// Product Variations

export const updateVariations = (productId, formData) =>
  api.put(`/product/${productId}/variations`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const generateVariants = (productId) =>
  api.post(`/product/${productId}/generate-variants`);

export const saveVariants = (productId, data) =>
  api.put(`/product/${productId}/save-variants`, data);


// Product Review & Approval (Admin)

export const getProductForReview = (id) =>
  api.get(`/product/${id}/review`);

export const getPendingProducts = () =>
  api.get("/product/pending");

export const approveProduct = (id) =>
  api.put(`/product/${id}/approve`);

export const rejectProduct = (id, reason) =>
  api.put(`/product/${id}/reject`, { reason });


export const getAllProducts = (params = {}) =>
  api.get("/product", { params });

export const getPublicProduct = (productId) =>
  api.get(`/product/public/${productId}`);


// Product Soft Delete & Restore

export const softDeleteProduct = (productId) =>
  api.delete(`/product/${productId}`);

export const restoreProduct = (productId) =>
  api.patch(`/product/${productId}/restore`);

export const hardDeleteProduct = (productId) =>
  api.delete(`/product/${productId}/hard`);


export const getMyCart = () => api.get("/cart");

export const addToCart = (data) => api.post("/cart/add", data);

export const updateCartItem = (itemId, quantity) =>
  api.patch(`/cart/item/${itemId}`, { quantity });

export const removeFromCart = (itemId) =>
  api.delete(`/cart/item/${itemId}`);

export const clearCart = () => api.delete("/cart/clear");