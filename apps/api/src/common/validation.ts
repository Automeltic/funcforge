import { Injectable, PipeTransform, ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: any, _meta: ArgumentMetadata) {
    return value;
  }
}

export async function validateDto<T extends object>(dto: new (...args: any[]) => T, value: any): Promise<T> {
  const instance = plainToInstance(dto, value);
  const errors = await validate(instance as any);
  if (errors.length > 0) {
    const messages = errors
      .map((e) => Object.values(e.constraints || {}).join(', '))
      .join('; ');
    throw new BadRequestException(messages);
  }
  return instance;
}