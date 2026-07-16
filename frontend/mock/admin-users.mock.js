/**
 * mock/admin-users.mock.js
 * Salinan bentuk response GET /api/admin/users (API_CONTRACT.md §5.7).
 * Dipakai sementara sebelum backend siap. Dihapus/diabaikan setelah integrasi.
 */

const mockAdminUserList = {
  success: true,
  data: [
    { id: 12, username: "yumeko123", email: "yumeko@example.com", full_name: "Yumeko Saito", created_at: "2026-05-01T09:00:00+07:00" },
    { id: 13, username: "haruto_k", email: "haruto@example.com", full_name: "Haruto Kobayashi", created_at: "2026-05-03T11:20:00+07:00" },
    { id: 14, username: "mika_chan", email: "mika@example.com", full_name: "Mika Aoyama", created_at: "2026-05-10T15:45:00+07:00" },
    { id: 1, username: "admin", email: "admin@hakostar.com", full_name: "Admin HakoStar", created_at: "2026-04-01T08:00:00+07:00" },
  ],
  meta: { current_page: 1, per_page: 10, total: 4, last_page: 1 },
};
