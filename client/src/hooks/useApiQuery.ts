import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ApiResponse, PaginatedUsers, User, AuditLogEntry } from '../types';

type QueryKey = ['profile'] | ['users', string] | ['auditLogs'];

export const useProfileQuery = (
  options?: UseQueryOptions<ApiResponse<User>, Error, ApiResponse<User>, QueryKey>
) => {
  const { tokens } = useAuth();
  return useQuery({
    queryKey: ['profile'],
    queryFn: () => {
      if (!tokens) throw new Error('Not authenticated');
      return api.profile(tokens);
    },
    enabled: Boolean(tokens),
    ...options,
  });
};

export const useUsersQuery = (
  params: URLSearchParams,
  options?: UseQueryOptions<ApiResponse<PaginatedUsers>, Error, ApiResponse<PaginatedUsers>, QueryKey>
) => {
  const { tokens } = useAuth();
  const key = ['users', params.toString()] as QueryKey;

  return useQuery({
    queryKey: key,
    queryFn: () => {
      if (!tokens) throw new Error('Not authenticated');
      return api.users(tokens, params);
    },
    enabled: Boolean(tokens),
    ...options,
  });
};

export const useAuditLogsQuery = (
  options?: UseQueryOptions<ApiResponse<AuditLogEntry[]>, Error, ApiResponse<AuditLogEntry[]>, QueryKey>
) => {
  const { tokens } = useAuth();
  return useQuery({
    queryKey: ['auditLogs'],
    queryFn: () => {
      if (!tokens) throw new Error('Not authenticated');
      return api.auditLogs(tokens);
    },
    enabled: Boolean(tokens),
    ...options,
  });
};

