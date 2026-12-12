export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

export function createFixedClock(isoDateTime: string | Date): Clock {
  let current = isoDateTime instanceof Date ? new Date(isoDateTime.getTime()) : new Date(isoDateTime);
  return {
    now: () => new Date(current.getTime()),
  };
}
