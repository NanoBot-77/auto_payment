const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  DRIVER: 'Driver'
};

const PERMISSIONS = {
  // Customers
  CUSTOMERS_VIEW: 'Customers:View',
  CUSTOMERS_CREATE: 'Customers:Create',
  CUSTOMERS_EDIT: 'Customers:Edit',
  CUSTOMERS_DELETE: 'Customers:Delete',

  // Payments / Transactions
  PAYMENTS_VIEW: 'Payments:View',
  PAYMENTS_CREATE: 'Payments:Create',
  PAYMENTS_EDIT: 'Payments:Edit',
  PAYMENTS_DELETE: 'Payments:Delete',

  // Follow-ups
  FOLLOWUPS_VIEW: 'Followups:View',
  FOLLOWUPS_EDIT: 'Followups:Edit',

  // Reports
  REPORTS_VIEW: 'Reports:View',

  // Products
  PRODUCTS_VIEW: 'Products:View',
  PRODUCTS_CREATE: 'Products:Create',
  PRODUCTS_EDIT: 'Products:Edit',
  PRODUCTS_DELETE: 'Products:Delete',

  // Quotations
  QUOTATIONS_VIEW: 'Quotations:View',
  QUOTATIONS_CREATE: 'Quotations:Create',
  QUOTATIONS_EDIT: 'Quotations:Edit',
  QUOTATIONS_DELETE: 'Quotations:Delete',
  QUOTATIONS_CONVERT: 'Quotations:Convert',

  // Invoices
  INVOICES_VIEW: 'Invoices:View',
  INVOICES_CREATE: 'Invoices:Create',
  INVOICES_EDIT: 'Invoices:Edit',
  INVOICES_DELETE: 'Invoices:Delete',
  INVOICES_PAYMENT: 'Invoices:RecordPayment',
  INVOICES_CANCEL: 'Invoices:Cancel',

  // Company Settings
  SETTINGS_VIEW: 'Settings:View',
  SETTINGS_EDIT: 'Settings:Edit',
};

// Define what permissions each role has
const ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS), // All access
  [ROLES.DRIVER]: [
    PERMISSIONS.CUSTOMERS_VIEW,
    PERMISSIONS.PAYMENTS_CREATE,
    PERMISSIONS.PAYMENTS_VIEW
  ]
};


class AuthService {
  constructor() {
    this.currentUser = null;
    this.loadSession();
  }

  loadSession() {
    try {
      const savedUser = localStorage.getItem('merchant_auth_user');
      if (savedUser) {
        this.currentUser = JSON.parse(savedUser);
      }
    } catch (err) {
      console.error('Failed to load user session', err);
    }
  }

  getUserPassword(email) {
    return null; // Deprecated, passwords are on backend now
  }

  changePassword(email, oldPassword, newPassword) {
    return { success: false, error: 'Password change is disabled while migrating to backend.' };
  }

  login(user) {
    this.currentUser = user;
    localStorage.setItem('merchant_auth_user', JSON.stringify(user));
    localStorage.setItem('merchant_auth_status', 'true'); // For legacy compatibility
  }

  logout() {
    this.currentUser = null;
    localStorage.removeItem('merchant_auth_user');
    localStorage.setItem('merchant_auth_status', 'false');
  }

  getUserProfile(email) {
    const userEmail = (email || this.currentUser?.email || '').trim().toLowerCase();
    if (!userEmail) return null;
    try {
      const saved = localStorage.getItem(`merchant_profile_${userEmail}`);
      if (saved) return JSON.parse(saved);
    } catch { }

    // Fallback to current user
    if (this.currentUser) {
      return {
        name: this.currentUser.name,
        role: this.currentUser.role,
        merchantId: this.currentUser.merchantId || 'MID-984210-IN',
        email: this.currentUser.email,
        phone: this.currentUser.phone || '+91 98765 43210',
        avatar: null
      };
    }
    return null;
  }

  saveUserProfile(email, profileData) {
    const userEmail = (email || this.currentUser?.email || '').trim().toLowerCase();
    if (!userEmail) return;
    try {
      localStorage.setItem(`merchant_profile_${userEmail}`, JSON.stringify(profileData));
      window.dispatchEvent(new Event('profile_updated'));
    } catch (err) {
      console.error('Failed to save user profile:', err);
    }
  }

  getCurrentUser() {
    return this.currentUser;
  }

  hasPermission(permission) {
    if (!this.currentUser) return false;
    const role = this.currentUser.role;
    if (!ROLE_PERMISSIONS[role]) return false;
    return ROLE_PERMISSIONS[role].includes(permission);
  }
}

export const authService = new AuthService();
export { PERMISSIONS, ROLES };
