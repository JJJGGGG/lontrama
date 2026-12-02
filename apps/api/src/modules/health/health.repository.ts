import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DB, type Db } from '../../db';

export interface HealthRepository {
  // Resolves when the database answers, rejects when it can't be reached.
  ping(): Promise<void>;
}

@Injectable()
export class PostgresHealthRepository implements HealthRepository {
  constructor(@Inject(DB) private readonly db: Db) {}

  async ping(): Promise<void> {
    await this.db.execute(sql`select 1`);
  }
}
