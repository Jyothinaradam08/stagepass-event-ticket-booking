import { Request } from 'express';
import { BadRequestError } from './errors';

export function getRouteParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`Missing or invalid route parameter: ${name}`);
  }
  return value;
}
