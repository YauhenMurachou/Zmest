import { queryOptions, useQuery } from '@tanstack/react-query';

import { checkServerHealth } from 'src/api/api';
import { queryKeys } from 'src/lib/react-query/queryKeys';

// Retry only the public probe. A sleeping instance can return HTML or fail CORS
// until it starts, and login and registration must never replay credentials.
export const serverHealthQuery = queryOptions({
  queryKey: queryKeys.health,
  queryFn: ({ signal }) => checkServerHealth(signal),
  networkMode: 'always',
  retry: 6,
  retryDelay: 10000,
  staleTime: 60000,
  refetchOnReconnect: false,
});

export const useServerReady = () =>
  useQuery({
    ...serverHealthQuery,
    enabled: process.env.NODE_ENV === 'production',
  });
