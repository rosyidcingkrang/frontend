/**
 * mock/admin-dashboard.mock.js
 * Data ringkas untuk admin/dashboard.html.
 * Kontrak tidak mendefinisikan endpoint stats khusus — dashboard dihitung dari
 * GET /api/admin/events (total + recent), GET /api/admin/bands, GET /api/admin/users,
 * dan total tiket dari v_ticket_history (lihat js/admin/dashboard.js untuk cara agregasi).
 * Dipakai sementara sebelum backend siap. Dihapus/diabaikan setelah integrasi.
 */

const mockAdminStats = {
  total_events: 12,
  total_bands: 24,
  total_users: 156,
  total_tickets: 892,
};

const mockRecentEvents = {
  success: true,
  data: [
    { id: 8, title: "HakoStar Live Night Vol.4", event_date: "2026-08-01", venue_note: "Hall A", status: "upcoming" },
    { id: 9, title: "Shoegaze & Chill", event_date: "2026-08-10", venue_note: "Hall B", status: "upcoming" },
    { id: 6, title: "Acoustic Sunset Session", event_date: "2026-07-15", venue_note: "Hall A", status: "live" },
    { id: 7, title: "Indie Rock Weekend", event_date: "2026-06-28", venue_note: "Hall B", status: "past" },
    { id: 10, title: "Metal Night: Ashes", event_date: "2026-06-15", venue_note: "Hall A", status: "past" },
  ],
};
