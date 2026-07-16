/**
 * mock/admin-bands.mock.js
 * Salinan bentuk response GET /api/admin/bands (API_CONTRACT.md §5.6).
 * Dipakai sementara sebelum backend siap. Dihapus/diabaikan setelah integrasi.
 */

const mockAdminBandList = {
  success: true,
  data: [
    { id: 1, name: "Kessoku Band", genre: "J-Rock", description: "Band rock asal Jepang dengan energi panggung tinggi.", logo_path: null },
    { id: 2, name: "Tame Impala", genre: "Psychedelic", description: "Proyek musik psychedelic/synth-pop.", logo_path: null },
    { id: 3, name: "Steve Lacy", genre: "R&B", description: "Musisi R&B kontemporer.", logo_path: null },
    { id: 4, name: "The Weeknd", genre: "Pop", description: "Artis pop/R&B internasional.", logo_path: null },
  ],
  meta: { current_page: 1, per_page: 10, total: 4, last_page: 1 },
};
