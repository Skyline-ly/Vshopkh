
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




export const createCategory = (formData) => {
  return api.post("/category/create", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};


export const getAllCategory = (params = {}) => {
  return api.get("/category/getAllCategory", { params });
};


export const updateCategory = (id, formData) => {
  return api.put(`/category/${id}/update`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};


export const userGetCategory = (id) => {
  return api.get(`/category/${id}`);
};


export const adminGetCategory = (id) => {
  return api.get(`/category/admin/${id}`);
};


export const softDeleteCategory = (id) => {
  return api.patch(`/category/${id}/soft-delete`);
};


export const restoreCategory = (id) => {
  return api.patch(`/category/${id}/restore`);
};


export const hardDeleteCategory = (id) => {
  return api.post(`/category/${id}/delete`);
};

export const createAttribute = (data) => api.post("/attribute/create", data);
export const getAttributes = (params = {}) => api.get("/attribute", { params });
export const getAttributeById = (id) => api.get(`/attribute/${id}`);
export const updateAttribute = (id, data) => api.put(`/attribute/update/${id}`, data);
export const softDeleteAttribute = (id) => api.delete(`/attribute/delete/${id}`);
export const restoreAttribute = (id) => api.patch(`/attribute/restore/${id}`);

export const createProductType = (formData) =>
  api.post("/product-type/create", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const getProductTypes = (params = {}) =>
  api.get("/product-type", { params });

export const getProductTypeById = (id) => api.get(`/product-type/${id}`);

export const updateProductType = (id, formData) =>
  api.put(`/product-type/update/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const softDeleteProductType = (id) =>
  api.delete(`/product-type/delete/${id}`);

export const restoreProductType = (id) =>
  api.patch(`/product-type/restore/${id}`);



export const createProduct = (data) => api.post("/product/create", data);

export const getMyProducts = (params = {}) =>
  api.get("/product/my-products", { params });
export const getProduct = (productId) => api.get(`/product/${productId}`);

export const updateVariations = (productId, formData) =>
  api.put(`/product/${productId}/variations`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const generateVariants = (productId) =>
  api.post(`/product/${productId}/generate-variants`);

export const saveVariants = (productId, data) =>
  api.put(`/product/${productId}/save-variants`, data);

export const submitProduct = (productId) =>
  api.patch(`/product/${productId}/submit`);

export const deleteProduct = (productId) =>
  api.delete(`/product/${productId}`);

export const getProductForReview = (id) => api.get(`/product/${id}/review`);

export const getPendingProducts = () => api.get("/product/pending");

export const approveProduct = (id) => api.put(`/product/${id}/approve`);
export const rejectProduct = (id, reason) =>
  api.put(`/product/${id}/reject`, { reason });
export const getAllProducts = (params = {}) =>
  api.get("/product", { params });

export const updateProduct = (productId, data) =>
  api.put(`/product/${productId}`, data);

export const softDeleteProduct = (productId) =>
  api.delete(`/product/${productId}`);

export const restoreProduct = (productId) =>
  api.patch(`/product/${productId}/restore`);

export const hardDeleteProduct = (productId) =>
  api.delete(`/product/${productId}/hard`);