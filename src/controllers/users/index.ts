import { Response } from 'express';
import { prisma, success, created, error } from '@/Utils';
import { isAwsS3Configured, uploadToS3 } from '@/Utils/aws';
import { AuthRequest } from '@/middleware/Auth';
import logger from '@/config/logger';

type LabourFiles = Record<string, Express.Multer.File[] | undefined>;

/** Primary file field names + *Url aliases (Postman often uses Url suffix for files). */
const LABOUR_DOC_FILE_KEYS = [
  'aadhaarFront',
  'aadhaarBack',
  'panFront',
  'panBack',
  'aadhaarFrontUrl',
  'aadhaarBackUrl',
  'panFrontUrl',
  'panBackUrl',
] as const;

function hasLabourUploadFiles(files: LabourFiles | undefined): boolean {
  if (!files) return false;
  return LABOUR_DOC_FILE_KEYS.some((k) => Boolean(files[k]?.[0]));
}

const LABOUR_DOCUMENT_UPLOAD_FAILED = 'LABOUR_DOCUMENT_UPLOAD_FAILED';

function parseSkillsRaw(raw: unknown): string[] {
  if (raw === undefined || raw === null || raw === '') return [];
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const p = JSON.parse(raw);
      return Array.isArray(p) ? p.map(String) : [];
    } catch {
      return raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

/** `skills`, JSON `skills`, or Postman-style `skills[0]`, `skills[1]`, … */
function parseSkillsFromBody(body: Record<string, unknown>): string[] {
  const direct = parseSkillsRaw(body.skills);
  if (direct.length) return direct;
  const indexed: string[] = [];
  for (let i = 0; i < 100; i++) {
    const key = `skills[${i}]`;
    const v = body[key];
    if (v === undefined || v === null || v === '') break;
    indexed.push(String(v).trim());
  }
  return indexed;
}

async function resolveLabourDocumentUrls(
  files: LabourFiles | undefined,
  body: Record<string, unknown>,
  mode: 'create' | 'update',
  existing?: {
    aadhaarFrontUrl?: string | null;
    aadhaarBackUrl?: string | null;
    panFrontUrl?: string | null;
    panBackUrl?: string | null;
  }
): Promise<{
  aadhaarFrontUrl: string | null;
  aadhaarBackUrl: string | null;
  panFrontUrl: string | null;
  panBackUrl: string | null;
}> {
  async function resolve(
    primary: 'aadhaarFront' | 'aadhaarBack' | 'panFront' | 'panBack',
    urlKey:
      | 'aadhaarFrontUrl'
      | 'aadhaarBackUrl'
      | 'panFrontUrl'
      | 'panBackUrl'
  ): Promise<string | null> {
    const file =
      files?.[primary]?.[0] ?? files?.[urlKey]?.[0];
    if (file) {
      try {
        return await uploadToS3(file, 'labours/documents');
      } catch (e) {
        logger.error(e);
        throw new Error(LABOUR_DOCUMENT_UPLOAD_FAILED);
      }
    }
    const raw = body[urlKey];
    if (raw !== undefined) {
      if (raw === null || raw === '') {
        return null;
      }
      if (typeof raw === 'string' && raw.trim()) {
        return raw.trim();
      }
      return null;
    }
    if (mode === 'update' && existing && existing[urlKey] !== undefined) {
      return existing[urlKey] ?? null;
    }
    return null;
  }

  return {
    aadhaarFrontUrl: await resolve('aadhaarFront', 'aadhaarFrontUrl'),
    aadhaarBackUrl: await resolve('aadhaarBack', 'aadhaarBackUrl'),
    panFrontUrl: await resolve('panFront', 'panFrontUrl'),
    panBackUrl: await resolve('panBack', 'panBackUrl'),
  };
}

export const getUsers = async (
  _req: AuthRequest,
  res: Response
): Promise<any> => {
  try {
    const users = await prisma.user.findMany({
      include: {
        Auth: {
          select: {
            id: true,
            loginWith: true,
          },
        },
        role: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      }
    });
    return success(res, 'Users fetched successfully', users);
  } catch (err) {
    return error(res, 'Failed to fetch users');
  }
};

export const getUserById = async (req: AuthRequest, res: Response) => {
  try {

    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id: id as string }
    });
    if (!user) return error(res, 'User not found', 404);
    return success(res, 'User fetched', user);
  } catch (err) {
    console.log(err);
    return error(res, 'Error fetching user');
  }
};

export const updateUser = async (req: AuthRequest, res: Response) => {
  try {

    const { id } = req.params;
    
    const user = await prisma.user.update({
      where: { id: id as string },
      data: req.body,
    });
    return created(res, 'User updated successfully', user);
  } catch (err) {
    logger.error(err)
    return error(res, 'Failed to update user');
  }
};

function parseNonNegativeRate(raw: unknown): number {
  if (raw === undefined || raw === null || raw === '') return 0;
  const n = typeof raw === 'number' ? raw : parseFloat(String(raw));
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

function parseAge(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const n = typeof raw === 'number' ? raw : parseInt(String(raw), 10);
  if (!Number.isFinite(n)) return undefined;
  return n;
}

function parseLabourStatus(raw: unknown): 'ACTIVE' | 'INACTIVE' | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const u = String(raw).toUpperCase();
  if (u === 'ACTIVE' || u === 'INACTIVE') return u;
  return undefined;
}

/** Add labour — JSON or multipart (files → S3). PAN back (`panBack` / `panBackUrl`) is optional. */
export const addLabour = async (req: AuthRequest, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const {
      name,
      phone,
      email,
      address,
      age: ageRaw,
      gender,
      experience,
      aadhaarNumber,
      panNumber,
      rateDayShift,
      rateEveningShift,
      rateNightShift,
      rateLateNightShift,
      status: statusRaw,
    } = body as Record<string, string | number | undefined>;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return error(res, 'Full name is required', 400);
    }
    if (!address || typeof address !== 'string' || !address.trim()) {
      return error(res, 'Address is required', 400);
    }
    if (!gender || typeof gender !== 'string' || !gender.trim()) {
      return error(res, 'Gender is required', 400);
    }

    const age = parseAge(ageRaw);
    if (age === undefined) {
      return error(res, 'Age is required', 400);
    }
    if (age < 18) {
      return error(res, 'Labour must be 18 years or above', 400);
    }

    const files = req.files as LabourFiles | undefined;
    if (hasLabourUploadFiles(files) && !isAwsS3Configured()) {
      return error(
        res,
        'Document upload requires AWS S3. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_BUCKET_NAME.',
        503
      );
    }

    const docs = await resolveLabourDocumentUrls(files, body, 'create');

    const skillList = parseSkillsFromBody(body);
    const labourStatus = parseLabourStatus(statusRaw) ?? 'ACTIVE';

    const str = (v: unknown) =>
      v === undefined || v === null || v === '' ? '' : String(v).trim();

    const labour = await prisma.labours.create({
      data: {
        name: name.trim(),
        phone: str(phone) || null,
        email: str(email) || null,
        address: address.trim(),
        age,
        gender: gender.trim(),
        skills: skillList,
        experience:
          experience === undefined || experience === null || experience === ''
            ? null
            : String(experience),
        aadhaarNumber: str(aadhaarNumber) || null,
        aadhaarFrontUrl: docs.aadhaarFrontUrl,
        aadhaarBackUrl: docs.aadhaarBackUrl,
        panNumber: str(panNumber) || null,
        panFrontUrl: docs.panFrontUrl,
        panBackUrl: docs.panBackUrl,
        rateDayShift: parseNonNegativeRate(rateDayShift),
        rateEveningShift: parseNonNegativeRate(rateEveningShift),
        rateNightShift: parseNonNegativeRate(rateNightShift),
        rateLateNightShift: parseNonNegativeRate(rateLateNightShift),
        verificationStatus: 'PENDING',
        status: labourStatus,
        addedbyId: req.userId as string,
      },
    });
    return created(res, 'Labour added successfully', labour);
  } catch (err) {
    if (err instanceof Error && err.message === LABOUR_DOCUMENT_UPLOAD_FAILED) {
      return error(
        res,
        'Failed to upload labour documents to S3. Check AWS credentials, bucket, and permissions.',
        502
      );
    }
    logger.error(err);
    return error(res, 'Failed to add labour');
  }
};

export const getLabours = async (req: AuthRequest, res: Response) => {
  try {
    const labours = await prisma.labours.findMany({
      include: {
        addedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      }
    });
    return success(res, 'Labours fetched successfully', labours);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch labours');
  }
};

export const getUserByRole = async (req: AuthRequest, res: Response) => {
  try {
    const { roleId } = req.params;
    const users = await prisma.user.findMany({
      where: { roleId: roleId as string },
    });
    return success(res, 'Users fetched successfully', users);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch users');
  }
};

export const getAllManagers = async (req: AuthRequest, res: Response) => {
  try {
    const managers = await prisma.user.findMany({
      where: { role: { name: 'manager' } },
    });
    return success(res, 'Managers fetched successfully', managers);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to fetch managers');
  }
};

export const updateLabour = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const body = (req.body ?? {}) as Record<string, unknown>;

    const existing = await prisma.labours.findUnique({
      where: { id: id as string },
    });
    if (!existing) {
      return error(res, 'Labour not found', 404);
    }

    const files = req.files as LabourFiles | undefined;
    if (hasLabourUploadFiles(files) && !isAwsS3Configured()) {
      return error(
        res,
        'Document upload requires AWS S3. Set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, and AWS_BUCKET_NAME.',
        503
      );
    }

    const docs = await resolveLabourDocumentUrls(files, body, 'update', {
      aadhaarFrontUrl: existing.aadhaarFrontUrl,
      aadhaarBackUrl: existing.aadhaarBackUrl,
      panFrontUrl: existing.panFrontUrl,
      panBackUrl: existing.panBackUrl,
    });

    const {
      name,
      phone,
      email,
      address,
      age: ageRaw,
      gender,
      skills,
      experience,
      aadhaarNumber,
      panNumber,
      rateDayShift,
      rateEveningShift,
      rateNightShift,
      rateLateNightShift,
      verificationStatus,
      status,
    } = body as Record<string, unknown>;

    const data: Record<string, unknown> = {};

    if (name !== undefined) data.name = typeof name === 'string' ? name.trim() : name;
    if (phone !== undefined) data.phone = phone === '' || phone === null ? null : String(phone).trim();
    if (email !== undefined) data.email = email === '' || email === null ? null : String(email).trim();
    if (address !== undefined) data.address = address === '' || address === null ? null : String(address).trim();
    if (gender !== undefined) data.gender = gender === '' || gender === null ? null : String(gender).trim();
    if (experience !== undefined) data.experience = experience ?? null;
    const skillsTouched =
      skills !== undefined ||
      body.skills !== undefined ||
      Object.keys(body).some((k) => k.startsWith('skills['));
    if (skillsTouched) {
      data.skills = parseSkillsFromBody(body);
    }
    if (aadhaarNumber !== undefined) {
      data.aadhaarNumber = aadhaarNumber === '' || aadhaarNumber === null ? null : String(aadhaarNumber).trim();
    }
    if (panNumber !== undefined) {
      data.panNumber = panNumber === '' || panNumber === null ? null : String(panNumber).trim();
    }
    if (rateDayShift !== undefined) data.rateDayShift = parseNonNegativeRate(rateDayShift);
    if (rateEveningShift !== undefined) data.rateEveningShift = parseNonNegativeRate(rateEveningShift);
    if (rateNightShift !== undefined) data.rateNightShift = parseNonNegativeRate(rateNightShift);
    if (rateLateNightShift !== undefined) data.rateLateNightShift = parseNonNegativeRate(rateLateNightShift);
    if (verificationStatus !== undefined) data.verificationStatus = verificationStatus;
    if (status !== undefined) data.status = status;

    data.aadhaarFrontUrl = docs.aadhaarFrontUrl;
    data.aadhaarBackUrl = docs.aadhaarBackUrl;
    data.panFrontUrl = docs.panFrontUrl;
    data.panBackUrl = docs.panBackUrl;

    if (ageRaw !== undefined) {
      const age = parseAge(ageRaw);
      if (age === undefined) {
        return error(res, 'Invalid age', 400);
      }
      if (age < 18) {
        return error(res, 'Labour must be 18 years or above', 400);
      }
      data.age = age;
    }

    const labour = await prisma.labours.update({
      where: { id: id as string },
      data: data as any,
      include: {
        addedBy: {
          select: { id: true, name: true },
        },
      },
    });
    return success(res, 'Labour updated successfully', labour);
  } catch (err) {
    if (err instanceof Error && err.message === LABOUR_DOCUMENT_UPLOAD_FAILED) {
      return error(
        res,
        'Failed to upload labour documents to S3. Check AWS credentials, bucket, and permissions.',
        502
      );
    }
    logger.error(err);
    return error(res, 'Failed to update labour');
  }
};



export const deleteLabour = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    
    // Check if labour is in any team
    const labourInTeam = await prisma.teamPeoples.findFirst({
      where: { labourId: id as string },
    });
    
    if (labourInTeam) {
      return error(res, 'Cannot delete labour. Labour is assigned to a team', 400);
    }
    
    const labour = await prisma.labours.delete({
      where: { id: id as string },
    });
    return success(res, 'Labour deleted successfully', labour);
  } catch (err) {
    logger.error(err);
    return error(res, 'Failed to delete labour');
  }
};