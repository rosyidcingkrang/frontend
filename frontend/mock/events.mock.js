/**
 * mock/events.mock.js
 * Salinan bentuk response dari GET /api/events (API_CONTRACT.md §5.3)
 * Dipakai sementara sebelum backend siap. Dihapus/diabaikan setelah integrasi.
 */

const mockEventList = {
  success: true,
  data: [
    {
      id: 5,
      title: "HakoStar Live Night Vol.3",
      event_date: "2026-07-20",
      venue_note: "Hall B",
      poster_path: null,
      status: "upcoming",
      slot_count: 4,
    },
    {
      id: 6,
      title: "Acoustic Sunset Session",
      event_date: "2026-07-15",
      venue_note: "Hall A",
      poster_path: null,
      status: "live",
      slot_count: 2,
    },
    {
      id: 7,
      title: "Indie Rock Weekend",
      event_date: "2026-06-28",
      venue_note: "Hall B",
      poster_path: null,
      status: "past",
      slot_count: 5,
    },
    {
      id: 8,
      title: "HakoStar Live Night Vol.4",
      event_date: "2026-08-01",
      venue_note: "Hall A",
      poster_path: null,
      status: "upcoming",
      slot_count: 3,
    },
    {
      id: 9,
      title: "Shoegaze & Chill",
      event_date: "2026-08-10",
      venue_note: "Hall B",
      poster_path: null,
      status: "upcoming",
      slot_count: 2,
    },
    {
      id: 10,
      title: "Metal Night: Ashes",
      event_date: "2026-06-15",
      venue_note: "Hall A",
      poster_path: null,
      status: "past",
      slot_count: 4,
    },
  ],
  meta: { current_page: 1, per_page: 10, total: 12, last_page: 2 },
};
