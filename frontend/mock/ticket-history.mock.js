/**
 * mock/ticket-history.mock.js
 * Salinan bentuk response dari GET /api/tickets/history (API_CONTRACT.md §5.4)
 */

const mockTicketHistory = {
  success: true,
  data: [
    {
      ticket_id: 88,
      ticket_code: "HKS-8F2K9X1A",
      event_title: "HakoStar Live Night Vol.3",
      event_date: "2026-07-20",
      band_name: "Kessoku Band",
      start_time: "18:00",
      quantity: 2,
      total_price: 150000,
      purchased_at: "2026-07-13T10:15:00+07:00",
    },
    {
      ticket_id: 76,
      ticket_code: "HKS-3D7M2P9Q",
      event_title: "Indie Rock Weekend",
      event_date: "2026-06-28",
      band_name: "Sunset Riot",
      start_time: "19:00",
      quantity: 1,
      total_price: 90000,
      purchased_at: "2026-06-20T08:40:00+07:00",
    },
    {
      ticket_id: 60,
      ticket_code: "HKS-1A9Z5K3B",
      event_title: "Metal Night: Ashes",
      event_date: "2026-06-15",
      band_name: "Static Bloom",
      start_time: "20:00",
      quantity: 3,
      total_price: 255000,
      purchased_at: "2026-06-01T14:05:00+07:00",
    },
  ],
  meta: { current_page: 1, per_page: 10, total: 3, last_page: 1 },
};
