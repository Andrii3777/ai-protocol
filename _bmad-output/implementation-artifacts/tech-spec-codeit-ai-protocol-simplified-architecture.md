---
title: 'CodeIT AI Protocol Simplified Architecture'
slug: 'codeit-ai-protocol-simplified-architecture'
created: '2026-03-10T16:03:02+02:00'
status: 'implemented'
stepsCompleted: [1, 2, 3, 4, 5, 6, 7]
tech_stack: ['Next.js 14 App Router', 'TypeScript', 'PostgreSQL', 'Prisma ORM', 'Redux Toolkit', 'BlockNote']
files_to_modify: ['app/layout.tsx', 'app/page.tsx', 'prisma/schema.prisma', 'app/admin/page.tsx']
code_patterns: ['Clean Slate Next.js setup', 'Vibe Coding', 'Prisma schema first', 'Redux global state']
test_patterns: ['None specified yet']
---

# Tech-Spec: CodeIT AI Protocol Simplified Architecture

**Created:** 2026-03-10T16:03:02+02:00

## Overview

### Problem Statement

The company needs an internal portal to store information about AI tools, methodologies, and best practices. The goal is to compile AI tools in one centralized knowledge hub and simplify employee access to these tools. Development is done in a "vibe coding" style, so the initial architecture is heavily simplified.

### Solution

Build a modern Next.js/TypeScript fullstack web application using PostgreSQL (Prisma) for the database and Redux for state management. The application will organize content into a deeply nestable Category system, external Tool Cards (Items) that automatically fetch Open Graph metadata, and notion-style Documents editable via BlockNote. The portal includes a Tree-view Admin Panel with popup form editing for all data.

### Scope

**In Scope:**
- Fullstack Next.js web application with PostgreSQL (Prisma) integration.
- Content structure defined by a Category system, Tool Cards (Items), and Documents.
  ```text
  └ Golden Path
      └ Golden Path: NextJS AI Development
  ```
- BlockNote editor integration for instruction and guide documents.
- Automatic Open Graph metadata extraction from external URLs (title, description, image). Fallback to website `favicon` if `og:image` is not available.
- Unified tree-view Admin Panel with popup models for adding/editing categories, tools, and documents.
- Specific Layouts: Center island header (showing root categories where `parentId = null`), vertical category cards, and distinct item cards.
- Badge system for marking items (recommended, new, popular, etc.).

**Out of Scope:**
- Any user authentication or registration (Admin is open to all).
- Custom image hosting (only external image URLs are used).
- Deeply nested scroll-layouts (designs specify strict layout rows).

## Context for Development

### Codebase Patterns

Since this is a fresh setup based on the vibe coding specification:
- This is a **Clean Slate configuration**. No legacy codebase exists.
- The project will use Next.js 14 App Router conventions.
- Prisma ORM is strictly used for DB modeling following the provided schema models.
- BlockNote will be integrated for the WYSIWYG editor.
- Minimal custom UI components (CategoryCard, ItemCard) based on the layout requirements without unnecessary abstractions.

| File | Purpose |
| ---- | ------- |
| `prisma/schema.prisma` | Root database schema defining Category, Item, Document, DocumentBlock, and Badge models. |
| `app/layout.tsx` | Main application shell and layout containing the island header. |
| `app/page.tsx` | Root categories view displaying 4 vertical cards in a row. |
| `app/[categorySlug]/page.tsx` | Nested generic category view with "Back" button and subcategory/tool items. |
| `app/admin/page.tsx` | The central admin view featuring a deeply nested tree manager. |
| `components/admin/CategoryPopup.tsx` | Popup form for category management. |
| `components/admin/ToolPopup.tsx` | Popup form for item/tool management capable of metadata extraction. |
| `components/admin/DocumentPopup.tsx` | Popup containing BlockNote for rich document editing. |

### Technical Decisions

- The project prioritizes quick delivery via vibe coding.
- Image management relies on external links.
- No user authentication constraints initially.

#### Target Prisma Schema
To prevent relationship issues and ensure cascading works:

```prisma
model Category {
  id          String    @id @default(uuid())
  name        String
  slug        String
  description String?
  emoji       String
  order       Int       @default(0)

  parentId    String?
  parent      Category? @relation("CategoryTree", fields: [parentId], references: [id], onDelete: Cascade)
  children    Category[] @relation("CategoryTree")

  items       Item[]
  documents   Document[]

  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  @@index([parentId])
  @@unique([slug, parentId])
}

model Item {
  id          String   @id @default(uuid())
  title       String
  description String?
  image       String?
  link        String
  badge       Badge?
  order       Int      @default(0)

  categoryId  String
  category    Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([categoryId])
}

model Document {
  id          String   @id @default(uuid())
  title       String
  slug        String   @unique

  itemId      String?
  item        Item?    @relation(fields: [itemId], references: [id], onDelete: Cascade)

  categoryId  String?
  category    Category? @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  blocks      DocumentBlock[]

  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([itemId])
  @@index([categoryId])
}

model DocumentBlock {
  id          String   @id @default(uuid())
  type        String
  content     Json
  order       Int

  documentId  String
  document    Document @relation(fields: [documentId], references: [id], onDelete: Cascade)

  createdAt   DateTime @default(now())

  @@index([documentId])
}

enum Badge {
  recommended
  new
  popular
  experimental
  internal
}
```

## Implementation Plan

### Tasks

- [x] Task 1: Setup Prisma Schema
  - File: `prisma/schema.prisma`
  - Action: Define Category, Item, Document, DocumentBlock, and Badge ENUM. Include relations with `onDelete: Cascade`, self-referencing (Category tree), and `@@index` mappings for all foreign keys for fast querying. Run migration.
  - Notes: Ensure slug generation strategy is defined (`slug = slugify(name)`, with collision handling like `-2`, `-3`). Ensure an app-level validation constraint is strictly defined for Document creation, AND create a custom manual SQL migration to add a Postgres `CHECK` constraint: `ALTER TABLE "Document" ADD CONSTRAINT document_parent_check CHECK (("itemId" IS NOT NULL AND "categoryId" IS NULL) OR ("itemId" IS NULL AND "categoryId" IS NOT NULL));`
- [x] Task 2: Implement Base App Layout and State
  - File: `app/layout.tsx`, `store/store.ts`
  - Action: Setup Redux Provider, create the central header (island) with root categories and Admin link. Ensure header categories link directly to their root category slug (e.g., `/development`, `/life`).
  - Notes: Include global styling to match the vibe requirements.
- [x] Task 3: Root Categories View (Home Page)
  - File: `app/page.tsx`, `components/CategoryCard.tsx`
  - Action: Fetch root categories (parentId = null) using Prisma. Render using CategoryCard (emoji, name, description, Open button) in a 4-column layout.
- [x] Task 4: Nested Category & Item View
  - File: `app/[categorySlug]/page.tsx`, `components/ItemCard.tsx`
  - Action: Fetch category by slug, load children categories and items. Render a "Back" button at top right. Display categories in 4-card rows, and items in 2-card rows.
- [x] Task 5: Admin Tree View
  - File: `app/admin/page.tsx`
  - Action: Fetch the entire tree structure using a single recursive query or nested Prisma include (`include: { children: { include: { children: true, items: true } }, items: true, documents: true }`). Render as a fully expanded tree. Implement Hover actions: Edit, Add, Delete. Add "Add" menu for root level.
- [x] Task 6: Admin CRUD Popups
  - File: `components/admin/CategoryPopup.tsx`, `components/admin/ToolPopup.tsx`, `components/admin/DocumentPopup.tsx`
  - Action: Implement popup forms for managing entities. Handle URL Open Graph metadata extraction in ToolPopup automatically. Add an **"Override metadata"** toggle in `ToolPopup` so the admin can manually fix bad `og:title` or `og:image`. Enforce strict validation on `link` inputs to start with `https://` or `http://` to prevent `javascript:` injection.
- [x] Task 7: Integrate BlockNote Editor
  - File: `components/admin/DocumentPopup.tsx`, `app/docs/[slug]/page.tsx`
  - Action: Embed BlockNote in the Document popup. Create a standalone route to view documents with the read-only version of the editor.

### Acceptance Criteria

- [x] AC 1: Given no categories exist, when an admin navigates to `/admin` and clicks "Add Category", then a popup form appears, and upon submission, the new category is visible in the tree and root page.
- [x] AC 2: Given an existing tree, when an admin deletes a category, then a warning appears detailing that all subcategories, items, and documents will be deleted.
- [x] AC 3: Given forming a new Tool Card, when an admin pastes a valid URL, then the system automatically fetches the Open Graph metadata (Title, Description, Image) and populates the form.
- [x] AC 4: Given a user on a subcategory page, when the user looks at the top right, then a "Back" button is visible and navigating it leads to the parent category.
- [x] AC 5: Given a category view, when items are displayed, then they are strictly rendered 2 per row, showing the external image, title as a link, description, and badge.

## Additional Context

### Dependencies

- `@prisma/client`, `prisma` (Database ORM)
- `@reduxjs/toolkit`, `react-redux` (State Management)
- `@blocknote/core`, `@blocknote/react` (Document Editor)
- `cheerio` or `metadata-scraper` (For Open Graph scraping)

### Testing Strategy

- Manual testing for vibe coding MVP.
- Defer automated tests (Playwright, Jest) for later phases.

### Notes

- Automatic Slug generation should strip special characters and spaces, replacing them with hyphens. The slug is the primary lookup field for routing.
- Deletion logic requires Prisma Cascading Deletes to effectively remove subcategories, items, and documents without app-level loops.
