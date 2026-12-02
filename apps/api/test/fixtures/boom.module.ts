import { Controller, Get, Module } from '@nestjs/common';
import pg from 'pg';

export const ERROR_MARKER = 'marker-must-not-be-logged';

// Routes that fail on purpose, to prove what an error leaks. Used by the e2e tests and by the
// fixture bundle of the smoke test.
@Controller('boom')
class BoomController {
  @Get()
  plain(): never {
    throw new Error(`plain error with ${ERROR_MARKER}`);
  }

  @Get('pg')
  database(): never {
    const error = new pg.DatabaseError(`duplicate key value, ${ERROR_MARKER}`, 0, 'error');
    error.detail = `Key (email)=(${ERROR_MARKER}) already exists.`;
    throw error;
  }
}

@Module({ controllers: [BoomController] })
export class BoomModule {}
