import api from "./axios"; 

export const getPublicProducts = (params) =>
  api.get("/product", { params }).then((r) => r.data);

export const getPublicProduct = (productId) =>
  api.get(`/product/public/${productId}`).then((r) => r.data);

export const getPublicProductTypes = () =>
  api.get("/product-type/public").then((r) => r.data);

export const getPublicProductTypeFilters = (productTypeId) =>
  api.get(`/product-type/public/${productTypeId}/filters`).then((r) => r.data);

export const createProduct = (data) =>
  api.post("/product/create", data).then((r) => r.data);

export const getMyProducts = (params) =>
  api.get("/product/my-products", { params }).then((r) => r.data);

export const getProduct = (productId) =>
  api.get(`/product/${productId}`).then((r) => r.data);

export const updateProduct = (productId, data) =>
  api.put(`/product/${productId}`, data).then((r) => r.data);

export const updateVariations = (productId, formData) =>
  api
    .put(`/product/${productId}/variations`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    .then((r) => r.data);

export const generateVariants = (productId) =>
  api.post(`/product/${productId}/generate-variants`).then((r) => r.data);

export const saveVariants = (productId, variants) =>
  api.put(`/product/${productId}/save-variants`, { variants }).then((r) => r.data);

export const updateStockPrice = (productId, variants) =>
  api.patch(`/product/${productId}/stock-price`, { variants }).then((r) => r.data);

export const setActive = (productId, isActive) =>
  api.patch(`/product/${productId}/active`, { isActive }).then((r) => r.data);

export const submitProduct = (productId) =>
  api.patch(`/product/${productId}/submit`).then((r) => r.data);

export const dismissRevision = (productId) =>
  api.patch(`/product/${productId}/dismiss-revision`).then((r) => r.data);

export const softDelete = (productId) =>
  api.delete(`/product/${productId}`).then((r) => r.data);

export const restoreProduct = (productId) =>
  api.patch(`/product/${productId}/restore`).then((r) => r.data);

export const hardDeleteProduct = (productId) =>
  api.delete(`/product/${productId}/hard`).then((r) => r.data);

// Admin endpoints
export const getPending = (params) =>
  api.get("/product/pending", { params }).then((r) => r.data);

export const getForReview = (id) =>
  api.get(`/product/${id}/review`).then((r) => r.data);

export const approveProduct = (id) =>
  api.put(`/product/${id}/approve`).then((r) => r.data);

export const rejectProduct = (id, reason) =>
  api.put(`/product/${id}/reject`, { reason }).then((r) => r.data);

export const approveRevision = (id) =>
  api.put(`/product/${id}/revision/approve`).then((r) => r.data);

export const rejectRevision = (id, reason) =>
  api.put(`/product/${id}/revision/reject`, { reason }).then((r) => r.data);
