function futureIso(daysAhead, hourUtc = 13, minuteUtc = 30) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  d.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return d.toISOString();
}

export const PUBLIC_SHOWCASE_EVENTS = [
  {
    id: 1,
    eventCode: 'SPK-NEON-01',
    name: 'Neon Pulse',
    description:
      'High-voltage electronic music concert featuring live synth sets, laser stage visuals, and an open-air campus crowd.',
    venue: 'Main Amphitheatre',
    category: 'Concert',
    eventDateTime: futureIso(5, 13, 30),
    ticketPrice: 499,
    seatsAvailable: 180,
    imageUrl:
      'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 2,
    eventCode: 'SPK-GAR-02',
    name: 'Rangtaali Garba Night',
    description:
      'Traditional beats meet neon lights across a massive open ground with live dhol, folk artists, and midnight food stalls.',
    venue: 'Central Ground',
    category: 'Garba Night',
    eventDateTime: futureIso(8, 14, 0),
    ticketPrice: 299,
    seatsAvailable: 320,
    imageUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 3,
    eventCode: 'SPK-EUP-03',
    name: 'Euphoria College Fest',
    description:
      'Flagship three-day annual cultural festival spanning battle of bands, street dance showcases, and headline pro-nites.',
    venue: 'University Quadrangle',
    category: 'College Festival',
    eventDateTime: futureIso(12, 12, 0),
    ticketPrice: 399,
    seatsAvailable: 250,
    imageUrl:
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 4,
    eventCode: 'SPK-CRE-04',
    name: 'Creator Lab Workshop',
    description:
      'Hands-on product design and creative coding sprint led by alumni founders, designers, and engineers.',
    venue: 'Innovation Studio 204',
    category: 'Workshop',
    eventDateTime: futureIso(15, 5, 30),
    ticketPrice: 149,
    seatsAvailable: 60,
    imageUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 5,
    eventCode: 'SPK-SPO-05',
    name: 'Campus Cup Finals',
    description:
      'Floodlit inter-department football championship showdown with live commentary, supporter stands, and trophy ceremony.',
    venue: 'Athletics Stadium',
    category: 'Sports',
    eventDateTime: futureIso(18, 13, 0),
    ticketPrice: 99,
    seatsAvailable: 400,
    imageUrl:
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 6,
    eventCode: 'SPK-HAC-06',
    name: 'HackSpark 24H',
    description:
      '24-hour student hackathon focused on campus civic tech, developer tooling, and AI prototypes with mentor office hours.',
    venue: 'Engineering Auditorium',
    category: 'Hackathon',
    eventDateTime: futureIso(22, 4, 0),
    ticketPrice: 0,
    seatsAvailable: 120,
    imageUrl:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
  },
];

export function filterPublicEvents(events, filters) {
  return events.filter((evt) => {
    if (filters.name) {
      const q = filters.name.trim().toLowerCase();
      const matchesText =
        evt.name.toLowerCase().includes(q) ||
        evt.venue.toLowerCase().includes(q) ||
        evt.category.toLowerCase().includes(q);
      if (!matchesText) return false;
    }
    if (filters.category && evt.category.toLowerCase() !== filters.category.toLowerCase()) {
      return false;
    }
    if (filters.venue && !evt.venue.toLowerCase().includes(filters.venue.trim().toLowerCase())) {
      return false;
    }
    const eventMs = Date.parse(evt.eventDateTime);
    if (filters.startDate && eventMs < Date.parse(filters.startDate)) {
      return false;
    }
    if (filters.endDate && eventMs > Date.parse(filters.endDate)) {
      return false;
    }
    if (filters.minPrice !== '' && filters.minPrice !== undefined) {
      if (evt.ticketPrice < Number(filters.minPrice)) return false;
    }
    if (filters.maxPrice !== '' && filters.maxPrice !== undefined) {
      if (evt.ticketPrice > Number(filters.maxPrice)) return false;
    }
    return true;
  });
}
