import { apiClient } from './client';

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface RequestOtpResponse {
  mobileNumber: string;
  otpExpirySeconds: number;
  devOtp?: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface UserProfile {
  id: number;
  mobileNumber: string;
  email?: string;
  fullName?: string;
  status: string;
  roles: string[];
}

export async function requestOtp(mobileNumber: string): Promise<RequestOtpResponse> {
  const response = await apiClient.post<ApiEnvelope<RequestOtpResponse>>('/api/auth/request-otp', { mobileNumber });
  return response.data.data;
}

export async function verifyOtp(mobileNumber: string, otp: string, fullName?: string): Promise<TokenResponse> {
  const response = await apiClient.post<ApiEnvelope<TokenResponse>>('/api/auth/verify-otp', {
    mobileNumber,
    otp,
    fullName,
  });
  return response.data.data;
}

export async function fetchProfile(): Promise<UserProfile> {
  const response = await apiClient.get<ApiEnvelope<UserProfile>>('/api/users/me');
  return response.data.data;
}

export async function logout(refreshToken: string): Promise<void> {
  await apiClient.post('/api/auth/logout', { refreshToken });
}
