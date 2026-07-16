/**
 * mock/event-detail.mock.js
 * Salinan bentuk response dari GET /api/events/{id} (API_CONTRACT.md §5.3)
 */

const mockEventDetail = {
  success: true,
  data: {
    id: 5,
    title: "HakoStar Live Night Vol.3",
    event_date: "2026-07-20",
    venue_note: "Hall B",
    poster_path: null,
    status: "upcoming",
    slots: [
      {
        id: 21,
        band: { id: 3, name: "Kessoku Band", logo_path: null },
        start_time: "18:00",
        end_time: "18:40",
        price: 75000,
        stock_total: 100,
        stock_available: 34,
      },
      {
        id: 22,
        band: { id: 7, name: "Sunset Riot", logo_path: null },
        start_time: "19:00",
        end_time: "19:45",
        price: 90000,
        stock_total: 80,
        stock_available: 5,
      },
      {
        id: 23,
        band: { id: 9, name: "Neon Drift", logo_path: null },
        start_time: "20:00",
        end_time: "20:40",
        price: 60000,
        stock_total: 50,
        stock_available: 0,
      },
      {
        id: 24,
        band: { id: 11, name: "Static Bloom", logo_path: null },
        start_time: "21:00",
        end_time: "21:45",
        price: 85000,
        stock_total: 60,
        stock_available: 60,
      },
    ],
  },
};
