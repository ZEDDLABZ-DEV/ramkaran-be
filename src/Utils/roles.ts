/** JWT carries `role` = Role.name from DB (see auth login). */
export function isAdminRole(role?: string): boolean {
  if (!role) return false;
  const r = role.toLowerCase();
  return r === 'admin' || r === 'super_admin';
}

export function isAccountantRole(role?: string): boolean {
  return role?.toLowerCase() === 'accountant';
}

export function isSupervisorRole(role?: string): boolean {
  return role?.toLowerCase() === 'supervisor';
}

/** Books module: admins and accountants can add & list client payments and project expenses. */
export function canRecordBooksEntries(role?: string): boolean {
  return isAdminRole(role) || isAccountantRole(role);
}

/** Vendors usable on purchase orders: active and admin-approved. */
export function isVendorApprovedForPO(vendor: {
  status: string;
  approvalStatus: string;
}): boolean {
  return vendor.status === 'ACTIVE' && vendor.approvalStatus === 'APPROVED';
}
