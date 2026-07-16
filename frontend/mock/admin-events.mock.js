/**
 * mock/admin-events.mock.js
 * Salinan bentuk response GET /api/admin/events (API_CONTRACT.md §5.5) —
 * sama seperti GET /api/events publik ditambah field created_at, tanpa dibatasi status.
 * Dipakai sementara sebelum backend siap. Dihapus/diabaikan setelah integrasi.
 */

const mockAdminEventList = {
  success: true,
  data: [
    {
      id: 5, title: "HakoStar Live Night Vol.3", event_date: "2026-07-20", venue_note: "Hall B",
      poster_path: null, status: "upcoming", slot_count: 4, created_at: "2026-06-01T09:00:00+07:00",
    },
    {
      id: 6, title: "Acoustic Sunset Session", event_date: "2026-07-15", venue_note: "Hall A",
      poster_path: null, status: "live", slot_count: 2, created_at: "2026-06-03T10:15:00+07:00",
    },
    {
      id: 7, title: "Indie Rock Weekend", event_date: "2026-06-28", venue_note: "Hall B",
      poster_path: null, status: "past", slot_count: 5, created_at: "2026-05-20T14:00:00+07:00",
    },
    {
      id: 8, title: "HakoStar Live Night Vol.4", event_date: "2026-08-01", venue_note: "Hall A",
      poster_path: null, status: "upcoming", slot_count: 2, created_at: "2026-06-10T08:30:00+07:00",
    },
  ],
  meta: { current_page: 1, per_page: 10, total: 4, last_page: 1 },
};

/** Detail lengkap per event (untuk isi form edit + daftar slot) — bentuk sama seperti GET /api/events/{id} */
const mockAdminEventDetail = {
  5: {
    success: true,
    data: {
      id: 5, title: "HakoStar Live Night Vol.3", event_date: "2026-07-20", venue_note: "Hall B",
      poster_path: null, status: "upcoming",
      slots: [
        { id: 21, band: { id: 3, name: "Kessoku Band", logo_path: null }, start_time: "18:00", end_time: "18:40", price: 75000, stock_total: 100, stock_available: 34 },
        { id: 22, band: { id: 7, name: "The Weeknd" , logo_path: null }, start_time: "19:00", end_time: "19:45", price: 90000, stock_total: 80, stock_available: 12 },
      ],
    },
  },
  8: {
    success: true,
    data: {
      id: 8, title: "HakoStar Live Night Vol.4", event_date: "2026-08-01", venue_note: "Hall A",
      poster_path: null, status: "upcoming",
      slots: [
        { id: 30, band: { id: 4, name: "Steve Lacy", logo_path: null }, start_time: "20:00", end_time: "20:40", price: 60000, stock_total: 50, stock_available: 50 },
      ],
    },
  },
};

/** Band aktif untuk dropdown pemilihan slot — bentuk ringkas dari GET /api/admin/bands */
const mockBandOptions = [
  { id: 1, name: "Kessoku Band" },
  { id: 2, name: "Tame Impala" },
  { id: 3, name: "Steve Lacy" },
  { id: 4, name: "The Weeknd" },
];
