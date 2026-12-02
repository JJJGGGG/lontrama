import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { errorBody, errorType, statusOf } from './errors';

describe('statusOf', () => {
  it('takes the status of a Nest HttpException', () => {
    expect(statusOf(new NotFoundException('x'))).toBe(404);
  });

  it('takes the status of an http-errors style error', () => {
    expect(statusOf(Object.assign(new SyntaxError('bad json'), { status: 400 }))).toBe(400);
  });

  it.each([
    ['a plain error', new Error('boom')],
    ['a success status', Object.assign(new Error('x'), { status: 200 })],
    ['a string status', Object.assign(new Error('x'), { status: '400' })],
    ['null', null],
    ['a string', 'boom'],
  ])('answers 500 for %s', (_name, exception) => {
    expect(statusOf(exception)).toBe(500);
  });
});

describe('errorType', () => {
  it('names the class, not the message', () => {
    expect(errorType(new BadRequestException('hidden'))).toBe('BadRequestException');
  });

  it('does not describe a thrown non-error', () => {
    expect(errorType('hidden string')).toBe('unknown');
  });
});

describe('errorBody', () => {
  it('uses the status text and carries the request id', () => {
    expect(errorBody(500, 'r1')).toEqual({ statusCode: 500, message: 'Internal Server Error', requestId: 'r1' });
  });

  it('falls back to a generic text for an unknown status', () => {
    expect(errorBody(599, 'r1').message).toBe('Error');
  });
});
