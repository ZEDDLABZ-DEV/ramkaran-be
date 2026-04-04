/** JWT carries `role` = Role.name from DB (see auth login). */
export function isAdminRole(role?: string): boolean {
  if (!role) return false;
  const r = role.toLowerCase();
  return r === 'admin' || r === 'super_admin';
}

/** Vendors usable on purchase orders: active and admin-approved. */
export function isVendorApprovedForPO(vendor: {
  status: string;
  approvalStatus: string;
}): boolean {
  return vendor.status === 'ACTIVE' && vendor.approvalStatus === 'APPROVED';
}
