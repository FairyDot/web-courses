import { Transform } from 'class-transformer';

export const Trim = () =>
  Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') return value.trim();
    if (Array.isArray(value))
      return value.map((item) => (typeof item === 'string' ? item.trim() : item));
    return value;
  });
