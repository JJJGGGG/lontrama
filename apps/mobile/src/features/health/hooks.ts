import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '@/hooks/api-client';
import { queryKeys } from '@/hooks/queryKeys';
import { createHealthRepository } from './repository';
import { createHealthService } from './service';

export function useHealth() {
  const client = useApiClient();
  const [service] = useState(() => createHealthService(createHealthRepository(client)));
  return useQuery({ queryKey: queryKeys.health, queryFn: () => service.check() });
}
