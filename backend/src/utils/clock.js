const systemClock = {
  now: () => new Date(),
};

function createFixedClock(isoDateTime) {
  const fixedMs = isoDateTime instanceof Date ? isoDateTime.getTime() : new Date(isoDateTime).getTime();
  return {
    now: () => new Date(fixedMs),
    setNow: (nextIso) => {
      const nextMs = nextIso instanceof Date ? nextIso.getTime() : new Date(nextIso).getTime();
      return {
        now: () => new Date(nextMs),
      };
    },
  };
}

/**
 * Mutable controllable clock for boundary tests where time advances between requests.
 */
function createControllableClock(isoDateTime) {
  let currentMs = isoDateTime instanceof Date ? isoDateTime.getTime() : new Date(isoDateTime).getTime();
  return {
    now: () => new Date(currentMs),
    setTime(nextDateTime) {
      currentMs = nextDateTime instanceof Date ? nextDateTime.getTime() : new Date(nextDateTime).getTime();
    },
  };
}

module.exports = { systemClock, createFixedClock, createControllableClock };
