import React from 'react';
import { authService } from '../services/auth/AuthService';

/**
 * A wrapper component that conditionally renders its children
 * based on whether the current user has the required permission.
 * 
 * @param {string} permission - The required permission from PERMISSIONS enum.
 * @param {ReactNode} children - The UI to render if authorized.
 * @param {ReactNode} fallback - (Optional) The UI to render if unauthorized.
 */
export default function PermissionGuard({ permission, children, fallback = null }) {
  if (authService.hasPermission(permission)) {
    return <>{children}</>;
  }
  
  return fallback;
}
