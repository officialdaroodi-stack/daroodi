import { UserRole } from './types';

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  super_admin: 100,
  admin: 90,
  dev_frontend: 80,
  dev_backend: 80,
  product_manager: 70,
  finance_manager: 70,
  marketing_admin: 70,
  country_sales_manager: 50,
  product_editor: 40,
  order_checker: 40,
  regional_sales_agent: 30,
  customer: 10,
};

export function hasRole(currentRole: UserRole | undefined, requiredRoles: UserRole[]): boolean {
  if (!currentRole) return false;
  if (currentRole === 'super_admin') return true; // Super Admin has universal override
  return requiredRoles.includes(currentRole);
}

export function hasSalesCommission(role: UserRole) {
  return role === 'regional_sales_agent' || role === 'country_sales_manager';
}

export function canManageUsers(role: UserRole | undefined): boolean {
  return role === 'super_admin' || role === 'admin';
}

export function canManageProducts(role: UserRole | undefined): boolean {
  return (
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'product_manager' ||
    role === 'product_editor' ||
    role === 'dev_frontend'
  );
}

export function canManageOrders(role: UserRole | undefined): boolean {
  return (
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'product_manager' ||
    role === 'order_checker'
  );
}

export function canManageFinance(role: UserRole | undefined): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'finance_manager';
}

export function canManageMarketing(role: UserRole | undefined): boolean {
  return (
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'marketing_admin' ||
    role === 'country_sales_manager'
  );
}

export function isDeveloper(role: UserRole | undefined): boolean {
  return (
    role === 'super_admin' ||
    role === 'dev_frontend' ||
    role === 'dev_backend'
  );
}

export function canEditCMS(role: UserRole | undefined): boolean {
  return (
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'dev_frontend' ||
    role === 'marketing_admin'
  );
}

export function getRoleDisplayName(role: UserRole): string {
  const map: Record<UserRole, string> = {
    super_admin: 'Super admin',
    admin: 'Admin',
    dev_frontend: 'Website developer',
    dev_backend: 'Backend developer',
    product_manager: 'Product manager',
    product_editor: 'Product editor',
    order_checker: 'Order reviewer',
    finance_manager: 'Finance manager',
    marketing_admin: 'Marketing admin',
    country_sales_manager: 'Country sales manager',
    regional_sales_agent: 'Regional sales agent',
    customer: 'Customer',
  };
  return map[role] || role;
}


export function canEditPosts(role: UserRole | undefined): boolean {
  return canEditCMS(role) || role === 'product_editor';
}
