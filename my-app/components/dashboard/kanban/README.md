# Kanban Board — Frontend Updates

## What was added & improved

- **Card UI & Visual Hierarchy (`KanbanCard.tsx`)**
  - Added company initial avatars and color-coded AI match score badges (`85%+` high-match highlight).
  - Improved card elevation with layered shadows (`shadow-lg` / hover depth), clean header alignment without company name truncation, and clear priority/next-step indicators.

- **Add Application Flow (`KanbanBoard.tsx`, `KanbanToolbar.tsx`)**
  - Connected the **+ Add application** button to an interactive modal form.
  - Users can create new job application cards with Company, Role, Pipeline Stage (`Saved`, `Applied`, `Interview`, `Offer`, `Rejected`), AI Match %, Location/Notes, and High Priority flag.

- **Live Search, Filtering & Sorting (`KanbanBoard.tsx`, `KanbanToolbar.tsx`)**
  - **Search:** Real-time filtering by company name, role title, or notes across all columns.
  - **Status filter:** Switch between `All`, `Active` (hides Rejected), and `Closed` (Offer & Rejected).
  - **Tier filter:** Filter applications by AI Match score (`High 85%+` vs `Mid <85%`).
  - **Sort:** Sort cards within each column by `Recent`, `Match %`, or `Company` (A–Z), plus a one-click **Reset filters** button.
