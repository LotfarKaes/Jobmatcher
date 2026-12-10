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
- **Match Velocity Analytics (`MatchVelocityPanel.tsx`, `KanbanToolbar.tsx`)**
  - Connected the **Match velocity** button to toggle a real-time analytics panel displaying **Average AI Match %**, **Interview Conversion rate**, **Active Pipeline count**, and a stage distribution progress bar.

- **Save Jobs from Search to Kanban (`DashboardJobSearchView.tsx`, `lib/dashboard/kanban-storage.ts`)**
  - Added a **+ Save to Kanban** action button to Platsbanken job search cards so users can save listings directly to the **Saved** column with `localStorage` persistence.
  - ### Recent Updates
- **Smart AI Match Score (`72%–98%`)**: Automatically calculates a tailored match score when saving job ads from Platsbanken based on target roles (Frontend, React, TypeScript, Next.js), preferred locations (Malmö, Skåne, Remote), and skill keywords.
- **Direct Arbetsförmedlingen / Platsbanken Link (`AF ↗`)**: Saved job cards include a direct external link button (`AF ↗`) that opens the original job listing on Platsbanken in a new tab.
- **Dynamic Badges & Publication Metadata**: Automatically tags saved listings with `Platsbanken`, `High match` (for scores ≥ 88%), and `Local / Remote`, alongside the posting date.

