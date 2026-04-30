# Graph Report - CRM  (2026-04-30)

## Corpus Check
- 126 files · ~61,404 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 257 nodes · 166 edges · 5 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 19 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 9|Community 9]]

## God Nodes (most connected - your core abstractions)
1. `Select()` - 13 edges
2. `POST()` - 8 edges
3. `load()` - 6 edges
4. `GET()` - 6 edges
5. `createSupabaseServerClient()` - 4 edges
6. `PATCH()` - 4 edges
7. `useUser()` - 4 edges
8. `fetchEmergencyProfile()` - 3 edges
9. `fetchAppointments()` - 3 edges
10. `selectPatient()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `getDoctorAvailableSlots()` --calls--> `Select()`  [INFERRED]
  lib/utils.ts → components/ui/select.tsx
- `createServiceRoleClient()` --calls--> `POST()`  [INFERRED]
  lib/supabase/server.ts → app/api/appointments/route.ts
- `loadDoctors()` --calls--> `Select()`  [INFERRED]
  app/(dashboard)/admin/doctors/page.tsx → components/ui/select.tsx
- `load()` --calls--> `Select()`  [INFERRED]
  app/(dashboard)/doctor/prescriptions/[id]/page.tsx → components/ui/select.tsx
- `POST()` --calls--> `Select()`  [INFERRED]
  app/api/appointments/route.ts → components/ui/select.tsx

## Communities

### Community 0 - "Community 0"
Cohesion: 0.11
Nodes (11): loadDoctors(), fetchTabData(), handleRegistered(), loadPatients(), fetchAppointments(), fetchEmergencyProfile(), selectPatient(), onSubmit() (+3 more)

### Community 1 - "Community 1"
Cohesion: 0.12
Nodes (5): GET(), PATCH(), POST(), createServiceRoleClient(), createSupabaseServerClient()

### Community 2 - "Community 2"
Cohesion: 0.25
Nodes (4): DoctorAppointmentsPage(), Topbar(), useRole(), useUser()

### Community 3 - "Community 3"
Cohesion: 0.29
Nodes (1): load()

### Community 9 - "Community 9"
Cohesion: 0.67
Nodes (2): addTag(), handleKeyDown()

## Knowledge Gaps
- **Thin community `Community 3`** (7 nodes): `page.tsx`, `page.tsx`, `page.tsx`, `page.tsx`, `page.tsx`, `load()`, `toggleActive()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 9`** (4 nodes): `TagInput.tsx`, `addTag()`, `handleKeyDown()`, `removeTag()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Select()` connect `Community 0` to `Community 1`, `Community 3`, `Community 6`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Why does `POST()` connect `Community 1` to `Community 0`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Why does `load()` connect `Community 3` to `Community 0`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `Select()` (e.g. with `getDoctorAvailableSlots()` and `loadDoctors()`) actually correct?**
  _`Select()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `POST()` (e.g. with `createSupabaseServerClient()` and `Select()`) actually correct?**
  _`POST()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `GET()` (e.g. with `createSupabaseServerClient()` and `Select()`) actually correct?**
  _`GET()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Are the 3 inferred relationships involving `createSupabaseServerClient()` (e.g. with `POST()` and `GET()`) actually correct?**
  _`createSupabaseServerClient()` has 3 INFERRED edges - model-reasoned connections that need verification._