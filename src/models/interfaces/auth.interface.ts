import { UserRole } from '../enum/user-role.enum';

export interface ValidateUser {
  userId: string;
  username: string;
  email: string;
  role: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface loginResponse {
  success: boolean;
  message: string;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
}

export interface registerResponse {
  success: boolean;
  massage: string;
  data: {
    userId: string;
    username: string;
    email: string;
    password: string;
    fullName?: string;
    phoneNumber?: string;
    role: string;
    createAt: Date;
    updateAt: Date;
  };
}

export interface setupAdminResponse {
  success: boolean;
  message: string;
  data: {
    userId: string;
    username: string;
    email: string;
    password: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  };
}

export interface JWTPayload {
  userId: string;
  username: string;
  email: string;
  role: UserRole;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
}
