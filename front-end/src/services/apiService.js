const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api/v1";
const API_KEY = import.meta.env.VITE_API_KEY || "dyUIT372362iljkmsd,9zjs812`@@32389nmidhscjsdnhsuxe4e5rc67ivhjkp9,.,";

export function getAuthHeaders(isMultipart = false) {
  let user = null;
  try {
    const raw = localStorage.getItem('merchant_auth_user');
    if (raw) user = JSON.parse(raw);
  } catch {}

  const h = {
    "x-api-key": API_KEY,
    "x-merchant-id": user?.merchantId || "MID-984210-IN",
    "x-user-role": user?.role || "Super Admin",
  };
  if (!isMultipart) {
    h["Content-Type"] = "application/json";
  }
  return h;
}

const headers = new Proxy({}, {
  get: (target, prop) => getAuthHeaders()[prop],
  has: (target, prop) => prop in getAuthHeaders(),
  ownKeys: () => Reflect.ownKeys(getAuthHeaders()),
  getOwnPropertyDescriptor: (target, prop) => Reflect.getOwnPropertyDescriptor(getAuthHeaders(), prop),
});

export const apiService = {
  // Auth
  login: async (credentials) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers,
      body: JSON.stringify(credentials),
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.message || "Failed to login");
    }
    const json = await res.json();
    return json.data;
  },

  // Transactions
  getTransactions: async () => {
    const res = await fetch(`${API_URL}/transactions`, { headers });
    if (!res.ok) throw new Error("Failed to fetch transactions");
    const json = await res.json();
    return json.data || [];
  },

  createTransaction: async (data) => {
    const res = await fetch(`${API_URL}/transactions`, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create transaction");
    const json = await res.json();
    return json.data;
  },

  updateTransaction: async (id, data) => {
    const res = await fetch(`${API_URL}/transactions/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to update transaction");
    const json = await res.json();
    return json.data;
  },

  deleteTransaction: async (id) => {
    const res = await fetch(`${API_URL}/transactions/${id}`, {
      method: "DELETE",
      headers,
    });
    if (!res.ok) throw new Error("Failed to delete transaction");
    const json = await res.json();
    return json.data;
  },
  bulkDeleteTransactions: async (ids) => {
    const res = await fetch(`${API_URL}/transactions/bulk-delete`, {
      method: "POST",
      headers,
      body: JSON.stringify({ ids }),
    });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to bulk delete transactions"); }
    return (await res.json()).data;
  },

  // Customers
  getCustomers: async () => {
    const res = await fetch(`${API_URL}/customers`, { headers });
    if (!res.ok) throw new Error("Failed to fetch customers");
    const json = await res.json();
    return json.data || [];
  },

  createCustomer: async (data) => {
    // Backend expects multipart form data if we send photos, but we'll use JSON since no photos for now.
    // However, backend multer is expecting fields, but JSON might just work for text fields.
    const res = await fetch(`${API_URL}/customers`, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create customer");
    const json = await res.json();
    return json.data;
  },

  updateCustomer: async (id, data) => {
    const res = await fetch(`${API_URL}/customers/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to update customer");
    const json = await res.json();
    return json.data;
  },

  deleteCustomer: async (id) => {
    const res = await fetch(`${API_URL}/customers/${id}`, {
      method: "DELETE",
      headers,
    });
    if (!res.ok) throw new Error("Failed to delete customer");
    const json = await res.json();
    return json.data;
  },

  // Drivers
  getDrivers: async () => {
    const res = await fetch(`${API_URL}/drivers`, { headers });
    if (!res.ok) throw new Error("Failed to fetch drivers");
    const json = await res.json();
    return json.data || [];
  },

  createDriver: async (data) => {
    const res = await fetch(`${API_URL}/drivers`, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create driver");
    const json = await res.json();
    return json.data;
  },

  updateDriver: async (id, data) => {
    const res = await fetch(`${API_URL}/drivers/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to update driver");
    const json = await res.json();
    return json.data;
  },

  deleteDriver: async (id) => {
    const res = await fetch(`${API_URL}/drivers/${id}`, {
      method: "DELETE",
      headers,
    });
    if (!res.ok) throw new Error("Failed to delete driver");
    const json = await res.json();
    return json.data;
  },

  // Vehicles
  getVehicles: async () => {
    const res = await fetch(`${API_URL}/vehicles`, { headers });
    if (!res.ok) throw new Error("Failed to fetch vehicles");
    const json = await res.json();
    return json.data || [];
  },

  createVehicle: async (data) => {
    const res = await fetch(`${API_URL}/vehicles`, {
      method: "POST",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to create vehicle");
    const json = await res.json();
    return json.data;
  },

  updateVehicle: async (id, data) => {
    const res = await fetch(`${API_URL}/vehicles/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to update vehicle");
    const json = await res.json();
    return json.data;
  },

  deleteVehicle: async (id) => {
    const res = await fetch(`${API_URL}/vehicles/${id}`, {
      method: "DELETE",
      headers,
    });
    if (!res.ok) throw new Error("Failed to delete vehicle");
    const json = await res.json();
    return json.data;
  },

  // ── Product Categories ────────────────────────────────────────────────────
  getProductCategories: async (search = "") => {
    const url = new URL(`${API_URL}/product-categories`);
    if (search) url.searchParams.set("search", search);
    const res = await fetch(url.toString(), { headers });
    if (!res.ok) throw new Error("Failed to fetch product categories");
    const json = await res.json();
    return json.data || [];
  },
  createProductCategory: async (data) => {
    const res = await fetch(`${API_URL}/product-categories`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to create category"); }
    return (await res.json()).data;
  },
  updateProductCategory: async (id, data) => {
    const res = await fetch(`${API_URL}/product-categories/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to update category"); }
    return (await res.json()).data;
  },
  deleteProductCategory: async (id) => {
    const res = await fetch(`${API_URL}/product-categories/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to delete category"); }
    return (await res.json()).data;
  },

  // ── Products ──────────────────────────────────────────────────────────────
  getProducts: async (params = {}) => {
    const url = new URL(`${API_URL}/products`);
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { headers });
    if (!res.ok) throw new Error("Failed to fetch products");
    return (await res.json()).data;
  },
  getProduct: async (id) => {
    const res = await fetch(`${API_URL}/products/${id}`, { headers });
    if (!res.ok) throw new Error("Failed to fetch product");
    return (await res.json()).data;
  },
  createProduct: async (data) => {
    const res = await fetch(`${API_URL}/products`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to create product"); }
    return (await res.json()).data;
  },
  updateProduct: async (id, data) => {
    const res = await fetch(`${API_URL}/products/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to update product"); }
    return (await res.json()).data;
  },
  deleteProduct: async (id) => {
    const res = await fetch(`${API_URL}/products/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to archive product"); }
    return (await res.json()).data;
  },
  bulkDeleteProducts: async (ids) => {
    const res = await fetch(`${API_URL}/products/bulk-delete`, { method: "POST", headers, body: JSON.stringify({ ids }) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to bulk delete products"); }
    return (await res.json()).data;
  },

  // ── Quotations ────────────────────────────────────────────────────────────
  getQuotations: async (params = {}) => {
    const url = new URL(`${API_URL}/quotations`);
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { headers });
    if (!res.ok) throw new Error("Failed to fetch quotations");
    return (await res.json()).data;
  },
  getQuotation: async (id) => {
    const res = await fetch(`${API_URL}/quotations/${id}`, { headers });
    if (!res.ok) throw new Error("Failed to fetch quotation");
    return (await res.json()).data;
  },
  createQuotation: async (data) => {
    const res = await fetch(`${API_URL}/quotations`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to create quotation"); }
    return (await res.json()).data;
  },
  updateQuotation: async (id, data) => {
    const res = await fetch(`${API_URL}/quotations/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to update quotation"); }
    return (await res.json()).data;
  },
  deleteQuotation: async (id) => {
    const res = await fetch(`${API_URL}/quotations/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to delete quotation"); }
    return (await res.json()).data;
  },
  bulkDeleteQuotations: async (ids) => {
    const res = await fetch(`${API_URL}/quotations/bulk-delete`, { method: "POST", headers, body: JSON.stringify({ ids }) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to bulk delete quotations"); }
    return (await res.json()).data;
  },
  convertQuotationToInvoice: async (id) => {
    const res = await fetch(`${API_URL}/quotations/${id}/convert-to-invoice`, { method: "POST", headers, body: JSON.stringify({}) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to convert quotation"); }
    return (await res.json()).data;
  },

  // ── Invoices ──────────────────────────────────────────────────────────────
  getInvoices: async (params = {}) => {
    const url = new URL(`${API_URL}/invoices`);
    Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { headers });
    if (!res.ok) throw new Error("Failed to fetch invoices");
    return (await res.json()).data;
  },
  getInvoice: async (id) => {
    const res = await fetch(`${API_URL}/invoices/${id}`, { headers });
    if (!res.ok) throw new Error("Failed to fetch invoice");
    return (await res.json()).data;
  },
  createInvoice: async (data) => {
    const res = await fetch(`${API_URL}/invoices`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to create invoice"); }
    return (await res.json()).data;
  },
  updateInvoice: async (id, data) => {
    const res = await fetch(`${API_URL}/invoices/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to update invoice"); }
    return (await res.json()).data;
  },
  deleteInvoice: async (id) => {
    const res = await fetch(`${API_URL}/invoices/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to delete invoice"); }
    return (await res.json()).data;
  },
  bulkDeleteInvoices: async (ids) => {
    const res = await fetch(`${API_URL}/invoices/bulk-delete`, { method: "POST", headers, body: JSON.stringify({ ids }) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to bulk delete invoices"); }
    return (await res.json()).data;
  },
  cancelInvoice: async (id, cancelReason) => {
    const res = await fetch(`${API_URL}/invoices/${id}/cancel`, { method: "POST", headers, body: JSON.stringify({ cancelReason }) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to cancel invoice"); }
    return (await res.json()).data;
  },
  recordInvoicePayment: async (id, data) => {
    const res = await fetch(`${API_URL}/invoices/${id}/payments`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || "Failed to record payment"); }
    return (await res.json()).data;
  },
  getInvoicePayments: async (id) => {
    const res = await fetch(`${API_URL}/invoices/${id}/payments`, { headers });
    if (!res.ok) throw new Error("Failed to fetch payments");
    return (await res.json()).data;
  },

  // ── Company Settings ──────────────────────────────────────────────────────
  getCompanySettings: async () => {
    const res = await fetch(`${API_URL}/company-settings`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error("Failed to fetch company settings");
    return (await res.json()).data;
  },
  updateCompanySettings: async (data) => {
    const res = await fetch(`${API_URL}/company-settings`, {
      method: "PUT",
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.message || "Failed to update settings");
    }
    return (await res.json()).data;
  },
  uploadCompanyLogo: async (file) => {
    const formData = new FormData();
    formData.append("logo", file);
    const res = await fetch(`${API_URL}/company-settings/logo`, {
      method: "POST",
      headers: getAuthHeaders(true),
      body: formData,
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.message || "Failed to upload logo");
    }
    return (await res.json()).data;
  },
  deleteCompanyLogo: async () => {
    const res = await fetch(`${API_URL}/company-settings/logo`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.message || "Failed to remove logo");
    }
    return (await res.json()).data;
  },
  uploadCompanySignature: async (file) => {
    const formData = new FormData();
    formData.append("signature", file);
    const res = await fetch(`${API_URL}/company-settings/signature`, {
      method: "POST",
      headers: getAuthHeaders(true),
      body: formData,
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.message || "Failed to upload signature");
    }
    return (await res.json()).data;
  },
  deleteCompanySignature: async () => {
    const res = await fetch(`${API_URL}/company-settings/signature`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.message || "Failed to remove signature");
    }
    return (await res.json()).data;
  },
};
