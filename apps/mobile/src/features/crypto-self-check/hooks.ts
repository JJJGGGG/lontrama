import * as crypto from '@lontrama/crypto';
import { selfCheckFixtures } from '@lontrama/crypto/self-check-fixtures';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { queryKeys } from '@/hooks/queryKeys';
import { createCryptoSelfCheckService } from './service';

export function useCryptoSelfCheck() {
  const [service] = useState(() => createCryptoSelfCheckService(crypto, selfCheckFixtures));
  return useQuery({
    queryKey: queryKeys.cryptoSelfCheck,
    queryFn: () => service.run(),
    staleTime: Infinity, // the result can't change while the app runs
  });
}
