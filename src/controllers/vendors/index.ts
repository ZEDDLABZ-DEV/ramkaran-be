import { AuthRequest } from '@/middleware/Auth';
import { created, error, prisma, success } from '@/Utils';
import { isAwsS3Configured, uploadToS3, getSignedViewUrl } from '@/Utils/aws';
import { isAdminRole } from '@/Utils/roles';
import { Response } from 'express';
import logger from '@/config/logger';

type VendorFiles = Record<string, Express.Multer.File[] | undefined>;

const VENDOR_DOC_FILE_FIELDS = [
  'gstCertificate',
  'cancelledCheque',
  'agreementQuotation',
  'panCard',
] as const;

function hasVendorUploadFiles(files: VendorFiles | undefined): boolean {
  if (!files) return false;
  return VENDOR_DOC_FILE_FIELDS.some((k) => Boolean(files[k]?.[0]));
}

const VENDOR_DOCUMENT_UPLOAD_FAILED = 'VENDOR_DOCUMENT_UPLOAD_FAILED';

// Replace stored S3 document URLs with signed URLs (valid 1h) so they can be
// viewed even though the bucket blocks public access.
const withSignedVendorDocs = <
  T extends {
    gstCertificateUrl?: string | null;
    cancelledChequeUrl?: string | null;
    agreementQuotationUrl?: string | null;
    panCardUrl?: string | null;
  }
>(
  vendor: T
): T => ({
  ...vendor,
  gstCertificateUrl: vendor.gstCertificateUrl ? getSignedViewUrl(vendor.gstCertificateUrl) : vendor.gstCertificateUrl,
  cancelledChequeUrl: vendor.cancelledChequeUrl ? getSignedViewUrl(vendor.cancelledChequeUrl) : vendor.cancelledChequeUrl,
  agreementQuotationUrl: vendor.agreementQuotationUrl ? getSignedViewUrl(vendor.agreementQuotationUrl) : vendor.agreementQuotationUrl,
  panCardUrl: vendor.panCardUrl ? getSignedViewUrl(vendor.panCardUrl) : vendor.panCardUrl,
});

async function resolveVendorDocumentUrls(
  files: VendorFiles | undefined,
  body: Record<string, unknown>,
  mode: 'create' | 'update',
  existing?: {
    gstCertificateUrl?: string | null;
    cancelledChequeUrl?: string | null;
    agreementQuotationUrl?: string | null;
    panCardUrl?: string | null;
  }
): Promise<{
  gstCertificateUrl: string | null;
  cancelledChequeUrl: string | null;
  agreementQuotationUrl: string | null;
  panCardUrl: string | null;
}> {
  async function resolve(
    field: string,
    urlKey:
      | 'gstCertificateUrl'
      | 'cancelledChequeUrl'
      | 'agreementQuotationUrl'
      | 'panCardUrl'
  ): Promise<string | null> {
    const file = files?.[field]?.[0];
    if (file) {
      try {
        return await uploadToS3(file, 'vendors/documents');
      } catch (e) {
        logger.error(e);
        throw new Error(VENDOR_DOCUMENT_UPLOAD_FAILED);
      }
    }
    const raw = body[urlKey];
    if (raw !== undefined) {
      if (raw === null || raw === '') {
        return null;
      }
      if (typeof raw === 'string' && raw.trim()) {
        // Clients may echo back a signed URL from a previous response —
        // strip the signature query params so the stored URL never expires.
        const url = raw.trim();
        return url.includes('.amazonaws.com/') ? url.split('?')[0] : url;
      }
      return null;
    }
    if (mode === 'update' && existing && existing[urlKey] !== undefined) {
      return existing[urlKey] ?? null;
    }
    return null;
  }

  return {
    gstCertificateUrl: await resolve('gstCertificate', 'gstCertificateUrl'),
    cancelledChequeUrl: await resolve('cancelledCheque', 'cancelledChequeUrl'),
    agreementQuotationUrl: await resolve(
      'agreementQuotation',
      'agreementQuotationUrl'
    ),
    panCardUrl: await resolve('panCard', 'panCardUrl'),
  };
}

/**
 * Vendor types are admin-managed rows in the `VendorType` table.
 * Resolves the raw input to the canonical stored name (case-insensitive),
 * or null when it doesn't match any active type.
 */
async function resolveVendorType(raw: unknown): Promise<string | null> {
  if (raw === undefined || raw === null || raw === '' || typeof raw !== 'string') {
    return null;
  }
  const type = await prisma.vendorType.findFirst({
    where: {
      name: { equals: raw.trim(), mode: 'insensitive' },
      status: 'ACTIVE',
    },
  });
  return type ? type.name : null;
}

/** Admin only: create a vendor type for the vendor form dropdown. */
export const createVendorType = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) {
      return error(res, 'Only administrators can create vendor types', 403);
    }

    const { name, description } = req.body as {
      name?: string;
      description?: string;
    };

    if (!name || typeof name !== 'string' || !name.trim()) {
      return error(res, 'Vendor type name is required', 400);
    }

    const trimmedName = name.trim();

    const existing = await prisma.vendorType.findFirst({
      where: { name: { equals: trimmedName, mode: 'insensitive' } },
    });
    if (existing) {
      return error(res, 'Vendor type with this name already exists', 400);
    }

    const vendorType = await prisma.vendorType.create({
      data: {
        name: trimmedName,
        description: description?.trim() || null,
        createdById: req.userId ?? null,
      },
    });

    return created(res, 'Vendor type created successfully', vendorType);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to create vendor type', 500);
  }
};

/** Get all active vendor types (for the vendor form dropdown). */
export const getVendorTypes = async (_req: AuthRequest, res: Response) => {
  try {
    const vendorTypes = await prisma.vendorType.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { name: 'asc' },
    });

    return success(res, 'Vendor types fetched successfully', vendorTypes);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch vendor types', 500);
  }
};

/**
 * Create vendor — `multipart/form-data` with text fields + optional documents (PDF or common images).
 * Files are uploaded to S3 under `vendors/documents/`; stored columns:
 * `gstCertificateUrl`, `cancelledChequeUrl`, `agreementQuotationUrl`, `panCardUrl`.
 * File field names: `gstCertificate`, `cancelledCheque`, `agreementQuotation`, `panCard`.
 * Alternatively pass those same keys as URL strings in the body (no upload).
 */
export const createVendor = async (req: AuthRequest, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const {
      name,
      vendorType,
      contactPerson,
      phone,
      email,
      address,
      city,
      state,
      country,
      zipCode,
      pincode,
      gstNumber,
      panNumber,
      bankName,
      accountHolderName,
      accountNumber,
      ifscCode,
      notes,
    } = body as Record<string, string | undefined>;

    if (!name) {
      return error(res, 'Vendor name is required', 400);
    }

    const files = req.files as VendorFiles | undefined;
    if (hasVendorUploadFiles(files) && !isAwsS3Configured()) {
      return error(
        res,
        'Document upload requires AWS S3. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_BUCKET_NAME.',
        503
      );
    }

    const docs = await resolveVendorDocumentUrls(files, body, 'create');

    const resolvedType = await resolveVendorType(vendorType);
    if (vendorType !== undefined && vendorType !== null && vendorType !== '' && resolvedType === null) {
      return error(res, 'Invalid vendor type', 400);
    }

    const zipResolved = zipCode ?? pincode;

    // Check for duplicate vendor name
    const existingVendor = await prisma.vendor.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
      },
    });

    if (existingVendor) {
      return error(res, 'Vendor with this name already exists', 400);
    }

    const approvedByAdmin = isAdminRole(req.role);
    const approvalStatus = approvedByAdmin ? 'APPROVED' : 'PENDING';

    const vendor = await prisma.vendor.create({
      data: {
        name,
        vendorType: resolvedType ?? 'MATERIAL_SUPPLIER',
        contactPerson,
        phone,
        email,
        address,
        city,
        state,
        country,
        zipCode: zipResolved,
        gstNumber,
        panNumber,
        bankName,
        accountHolderName,
        accountNumber,
        ifscCode,
        gstCertificateUrl: docs.gstCertificateUrl,
        cancelledChequeUrl: docs.cancelledChequeUrl,
        agreementQuotationUrl: docs.agreementQuotationUrl,
        panCardUrl: docs.panCardUrl,
        notes,
        status: 'ACTIVE',
        approvalStatus,
      },
    });

    return created(
      res,
      approvedByAdmin
        ? 'Vendor created successfully'
        : 'Vendor submitted for admin approval',
      withSignedVendorDocs(vendor)
    );
  } catch (err) {
    if (err instanceof Error && err.message === VENDOR_DOCUMENT_UPLOAD_FAILED) {
      return error(
        res,
        'Failed to upload vendor documents to S3. Check AWS credentials, bucket, and permissions.',
        502
      );
    }
    logger.error(err);
    return error(res, 'Failed to create vendor', 500);
  }
};

// Get all vendors
export const getAllVendors = async (req: AuthRequest, res: Response) => {
  try {
    const { status, search, approvalStatus } = req.query;

    const where: any = {};

    if (status) {
      where.status = status as string;
    }

    if (approvalStatus) {
      where.approvalStatus = approvalStatus as string;
    }

    if (search) {
      const q = search as string;
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { contactPerson: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        { gstNumber: { contains: q, mode: 'insensitive' } },
        { panNumber: { contains: q, mode: 'insensitive' } },
      ];
    }

    const vendors = await prisma.vendor.findMany({
      where,
      include: {
        _count: {
          select: {
            purchaseOrders: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return success(res, 'Vendors fetched successfully', vendors.map(withSignedVendorDocs));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch vendors', 500);
  }
};

// Get vendor by ID
export const getVendorById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const vendor = await prisma.vendor.findUnique({
      where: { id: id as string },
      include: {
        purchaseOrders: {
          select: {
            id: true,
            poNumber: true,
            status: true,
            totalAmount: true,
            createdAt: true,
            materialRequest: {
              select: {
                project: {
                  select: {
                    id: true,
                    name: true,
                    projectId: true,
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        _count: {
          select: {
            purchaseOrders: true,
          },
        },
      },
    });

    if (!vendor) {
      return error(res, 'Vendor not found', 404);
    }

    return success(res, 'Vendor fetched successfully', withSignedVendorDocs(vendor));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch vendor', 500);
  }
};

// Update vendor
export const updateVendor = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const {
      name,
      vendorType,
      contactPerson,
      phone,
      email,
      address,
      city,
      state,
      country,
      zipCode,
      pincode,
      gstNumber,
      panNumber,
      bankName,
      accountHolderName,
      accountNumber,
      ifscCode,
      rating,
      notes,
    } = body as {
      name?: string;
      vendorType?: string;
      contactPerson?: string;
      phone?: string;
      email?: string;
      address?: string;
      city?: string;
      state?: string;
      country?: string;
      zipCode?: string;
      pincode?: string;
      gstNumber?: string;
      panNumber?: string;
      bankName?: string;
      accountHolderName?: string;
      accountNumber?: string;
      ifscCode?: string;
      rating?: number;
      notes?: string;
    };

    const existingVendor = await prisma.vendor.findUnique({
      where: { id: id as string },
    });

    if (!existingVendor) {
      return error(res, 'Vendor not found', 404);
    }

    const files = req.files as VendorFiles | undefined;
    if (hasVendorUploadFiles(files) && !isAwsS3Configured()) {
      return error(
        res,
        'Document upload requires AWS S3. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_BUCKET_NAME.',
        503
      );
    }

    const docs = await resolveVendorDocumentUrls(
      files,
      body,
      'update',
      {
        gstCertificateUrl: existingVendor.gstCertificateUrl,
        cancelledChequeUrl: existingVendor.cancelledChequeUrl,
        agreementQuotationUrl: existingVendor.agreementQuotationUrl,
        panCardUrl: existingVendor.panCardUrl,
      }
    );

    // Check for duplicate vendor name if name is being changed
    if (name && name !== existingVendor.name) {
      const duplicateVendor = await prisma.vendor.findFirst({
        where: {
          name: {
            equals: name,
            mode: 'insensitive',
          },
          id: {
            not: id as string,
          },
        },
      });

      if (duplicateVendor) {
        return error(res, 'Vendor with this name already exists', 400);
      }
    }

    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (vendorType !== undefined && vendorType !== null && vendorType !== '') {
      const resolved = await resolveVendorType(vendorType);
      if (resolved === null) {
        return error(res, 'Invalid vendor type', 400);
      }
      updateData.vendorType = resolved;
    }
    if (contactPerson !== undefined) updateData.contactPerson = contactPerson;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (address !== undefined) updateData.address = address;
    if (city !== undefined) updateData.city = city;
    if (state !== undefined) updateData.state = state;
    if (country !== undefined) updateData.country = country;
    if (zipCode !== undefined || pincode !== undefined) {
      updateData.zipCode = zipCode ?? pincode;
    }
    if (gstNumber !== undefined) updateData.gstNumber = gstNumber;
    if (panNumber !== undefined) updateData.panNumber = panNumber;
    if (bankName !== undefined) updateData.bankName = bankName;
    if (accountHolderName !== undefined) updateData.accountHolderName = accountHolderName;
    if (accountNumber !== undefined) updateData.accountNumber = accountNumber;
    if (ifscCode !== undefined) updateData.ifscCode = ifscCode;
    updateData.gstCertificateUrl = docs.gstCertificateUrl;
    updateData.cancelledChequeUrl = docs.cancelledChequeUrl;
    updateData.agreementQuotationUrl = docs.agreementQuotationUrl;
    updateData.panCardUrl = docs.panCardUrl;
    if (rating !== undefined) updateData.rating = rating;
    if (notes !== undefined) updateData.notes = notes;

    const updatedVendor = await prisma.vendor.update({
      where: { id: id as string },
      data: updateData,
      include: {
        _count: {
          select: {
            purchaseOrders: true,
          },
        },
      },
    });

    return success(res, 'Vendor updated successfully', withSignedVendorDocs(updatedVendor));
  } catch (err) {
    if (err instanceof Error && err.message === VENDOR_DOCUMENT_UPLOAD_FAILED) {
      return error(
        res,
        'Failed to upload vendor documents to S3. Check AWS credentials, bucket, and permissions.',
        502
      );
    }
    logger.error(err);
    return error(res, 'Failed to update vendor', 500);
  }
};

// Update vendor status
export const updateVendorStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return error(res, 'Status is required', 400);
    }

    const validStatuses = ['ACTIVE', 'INACTIVE', 'BLOCKED'];

    if (!validStatuses.includes(status)) {
      return error(res, 'Invalid status', 400);
    }

    const existingVendor = await prisma.vendor.findUnique({
      where: { id: id as string },
    });

    if (!existingVendor) {
      return error(res, 'Vendor not found', 404);
    }

    const updatedVendor = await prisma.vendor.update({
      where: { id: id as string },
      data: { status },
      include: {
        _count: {
          select: {
            purchaseOrders: true,
          },
        },
      },
    });

    return success(res, 'Vendor status updated successfully', withSignedVendorDocs(updatedVendor));
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to update vendor status', 500);
  }
};

// Delete vendor
export const deleteVendor = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const existingVendor = await prisma.vendor.findUnique({
      where: { id: id as string },
      include: {
        _count: {
          select: {
            purchaseOrders: true,
          },
        },
      },
    });

    if (!existingVendor) {
      return error(res, 'Vendor not found', 404);
    }

    // Check if vendor has any purchase orders
    if (existingVendor._count.purchaseOrders > 0) {
      return error(
        res,
        'Cannot delete vendor with existing purchase orders. Set status to INACTIVE instead.',
        400
      );
    }

    await prisma.vendor.delete({
      where: { id: id as string },
    });

    return success(res, 'Vendor deleted successfully');
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete vendor', 500);
  }
};

// Get vendor statistics
export const getVendorStats = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const vendor = await prisma.vendor.findUnique({
      where: { id: id as string },
      include: {
        purchaseOrders: {
          include: {
            items: true,
            grns: {
              where: {
                status: {
                  not: 'REJECTED',
                },
              },
              include: {
                items: true,
              },
            },
          },
        },
      },
    });

    if (!vendor) {
      return error(res, 'Vendor not found', 404);
    }

    // Calculate statistics
    const totalPOs = vendor.purchaseOrders.length;
    const totalAmount = vendor.purchaseOrders.reduce((sum: number, po: any) => sum + po.totalAmount, 0);
    
    const completedPOs = vendor.purchaseOrders.filter((po: any) => po.status === 'RECEIVED').length;
    const pendingPOs = vendor.purchaseOrders.filter(
      (po: any) => po.status === 'SENT' || po.status === 'APPROVED'
    ).length;
    const partiallyReceivedPOs = vendor.purchaseOrders.filter(
      (po: any) => po.status === 'PARTIALLY_RECEIVED'
    ).length;

    // Calculate on-time delivery percentage
    const receivedPOs = vendor.purchaseOrders.filter((po: any) => po.status === 'RECEIVED');
    const onTimeDeliveries = receivedPOs.filter((po: any) => {
      if (!po.expectedDelivery) return true;
      
      // Find the last GRN for this PO
      const lastGRN = po.grns.reduce((latest: any, grn: any) => {
        return !latest || new Date(grn.receivedDate) > new Date(latest.receivedDate)
          ? grn
          : latest;
      }, null as any);

      if (!lastGRN) return true;
      
      return new Date(lastGRN.receivedDate) <= new Date(po.expectedDelivery);
    }).length;

    const onTimePercentage = receivedPOs.length > 0
      ? Math.round((onTimeDeliveries / receivedPOs.length) * 100)
      : 0;

    // Calculate total items and damaged items
    let totalItemsDelivered = 0;
    let totalDamagedItems = 0;

    vendor.purchaseOrders.forEach((po: any) => {
      po.grns.forEach((grn: any) => {
        grn.items.forEach((item: any) => {
          totalItemsDelivered += item.receivedQuantity;
          totalDamagedItems += item.damagedQuantity;
        });
      });
    });

    const damageRate = totalItemsDelivered > 0
      ? ((totalDamagedItems / totalItemsDelivered) * 100).toFixed(2)
      : '0.00';

    const stats = {
      vendor: {
        id: vendor.id,
        name: vendor.name,
        status: vendor.status,
        rating: vendor.rating,
      },
      purchaseOrders: {
        total: totalPOs,
        completed: completedPOs,
        partiallyReceived: partiallyReceivedPOs,
        pending: pendingPOs,
      },
      financial: {
        totalAmount,
        averageOrderValue: totalPOs > 0 ? Math.round(totalAmount / totalPOs) : 0,
      },
      performance: {
        onTimeDeliveryPercentage: onTimePercentage,
        damageRate: parseFloat(damageRate),
        totalItemsDelivered,
        totalDamagedItems,
      },
    };

    return success(res, 'Vendor statistics fetched successfully', stats);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch vendor statistics', 500);
  }
};

/** Admin only: approve or reject a vendor submitted by supervisors. */
export const setVendorApproval = async (req: AuthRequest, res: Response) => {
  try {
    if (!isAdminRole(req.role)) {
      return error(res, 'Only administrators can approve or reject vendors', 403);
    }

    const { id } = req.params;
    const { approvalStatus } = req.body as { approvalStatus?: string };

    if (!approvalStatus || !['APPROVED', 'REJECTED'].includes(approvalStatus)) {
      return error(res, 'approvalStatus must be APPROVED or REJECTED', 400);
    }

    const existing = await prisma.vendor.findUnique({
      where: { id: id as string },
    });
    if (!existing) {
      return error(res, 'Vendor not found', 404);
    }

    const data: {
      approvalStatus: 'APPROVED' | 'REJECTED';
      status?: 'ACTIVE' | 'INACTIVE';
    } = {
      approvalStatus: approvalStatus as 'APPROVED' | 'REJECTED',
    };
    if (approvalStatus === 'REJECTED') {
      data.status = 'INACTIVE';
    }
    if (approvalStatus === 'APPROVED') {
      data.status = 'ACTIVE';
    }

    const vendor = await prisma.vendor.update({
      where: { id: id as string },
      data,
    });

    return success(
      res,
      approvalStatus === 'APPROVED'
        ? 'Vendor approved successfully'
        : 'Vendor rejected',
      withSignedVendorDocs(vendor)
    );
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to update vendor approval', 500);
  }
};

// Get active vendors (for dropdowns)
export const getActiveVendors = async (req: AuthRequest, res: Response) => {
  try {
    const vendors = await prisma.vendor.findMany({
      where: {
        status: 'ACTIVE',
        approvalStatus: 'APPROVED',
      },
      select: {
        id: true,
        name: true,
        vendorType: true,
        contactPerson: true,
        phone: true,
        email: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    return success(res, 'Active vendors fetched successfully', vendors);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch active vendors', 500);
  }
};
