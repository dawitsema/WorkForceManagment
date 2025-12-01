export type SecurityLevel = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'SECRET' | 'TOP_SECRET';

export interface UserAttributes {
  department?: string;
  location?: string;
  clearanceLevel?: number;
  employeeId?: string;
  jobTitle?: string;
  customAttributes?: Record<string, unknown>;
}

export interface Role {
  _id: string;
  name: string;
  description?: string;
}

export interface Permission {
  _id: string;
  name: string;
  description?: string;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  permissions: Permission[];
  securityLevel: SecurityLevel;
  attributes?: UserAttributes;
  loginAttempts?: number;
  isLocked?: boolean;
  isActive: boolean;
  isVerified: boolean;
  mfaEnabled?: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  user: User;
  tokens: Tokens;
  requiresMFA?: boolean;
}

export interface PaginatedUsers {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface AuditLogEntry {
  _id: string;
  userId?: string;
  username?: string;
  action: string;
  resource?: string;
  resourceId?: string;
  status: string;
  statusCode?: number;
  ipAddress?: string;
  userAgent?: string;
  riskLevel?: string;
  isSuspicious?: boolean;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

