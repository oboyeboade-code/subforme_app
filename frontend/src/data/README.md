# Static frontend data

- `types/` – type definitions only (no values).
- `landing/` – editorial + modern landing content. `categories.ts` holds the shared category
  presentation metadata and the pure helpers that map live `homeApi.getCategories()` results
  (live name and `providerCount` always win; unknown categories get a generic style).
- `app/offers.ts` – `ALL_OFFER_CATEGORIES`, used by the vendor service-request forms.
  Unused demo fixtures were removed; real data comes from the API.

No API calls belong in this folder. The old `src/lib/page/data.ts` was removed; import from `@/data/...`.
