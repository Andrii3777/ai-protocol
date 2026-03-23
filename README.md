# CodeIT AI Protocol

## Table of Contents
- [Project Overview](#project-overview)
- [Requirements](#requirements)
- [Tech Stack](#tech-stack)
- [Environment Variables](#environment-variables)
- [Database Schema](#database-schema)
- [Running the Application](#running-the-application)
- [Project Architecture](#project-architecture)
- [Features & Functionality](#features--functionality)
- [API Documentation](#api-documentation)

## Project Overview

The CodeIT AI Protocol is an internal enterprise portal designed to serve as a centralized, deeply structured knowledge hub. It catalogues AI tools, methodologies, and best practices. The goal is to simplify and unify employee access to AI tooling and documentation in a "vibe coding" style, maximizing utility with minimal overhead.

Core concepts involve:

  - **Categories:** A fully nestable tree structure for organizing content (e.g., `Golden Path > NextJS AI Development`).
  - **Items (Tools):** External tool cards with auto-extracted Open Graph metadata.
  - **Documents:** Rich-text Notion-style guides powered by BlockNote, living directly alongside Tools and Categories.
  - **Admin Panel:** A comprehensive, tree-based management interface for organizing all resources intuitively.

## Requirements

  - **Node.js**: v18+ (tested with v22.13.10 types)
  - **Package Manager**: `npm`
  - **Docker**: Optional but highly recommended for local database setup and consistent orchestration.
  - **PostgreSQL**: Required (if not using Docker for the database, provide your own local/hosted instance).

## Tech Stack

  - **Framework**: Next.js 14 (App Router)
  - **Language**: TypeScript
  - **Database & ORM**: PostgreSQL via Prisma ORM
  - **Authentication**: Better Auth (with Google OAuth integration)
  - **State Management**: Redux Toolkit & React-Redux
  - **Rich Text Editor**: BlockNote Core & React (`@blocknote/react`)
  - **Scraping**: Cheerio (for Open Graph metadata logic)
  - **Styling**: Global CSS (Glassmorphism design language) with Mantine Hooks
  - **Orchestration**: Docker & Docker Compose

## Environment Variables

Create a `.env` file at the root of the project. The following variables are required:

```env
# Database connection for standard local or production execution
DATABASE_URL=postgresql://postgres:postgresql377@localhost:5432/codeit_ai_protocol

# Better Auth configuration
BETTER_AUTH_SECRET=your_generated_secret_here
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth integration
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
```

  - **`DATABASE_URL`**: Used by Prisma to connect to PostgreSQL. Note: When running through Docker Compose (`docker-compose up`), the Next.js container automatically switches its internal host to `db` (`postgres://postgres:postgresql377@db:5432/codeit_ai_protocol`), so you only need `localhost` in your local `.env`.
  - **`BETTER_AUTH_SECRET`**: A random cryptic string used for signing authentication cookies and tokens.
  - **`BETTER_AUTH_URL`**: The canonical root URL of the project used by Better Auth for redirects and callback formulation.
  - **`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`**: OAuth credentials obtained from the Google Cloud Console.

## Database Schema

The schema is modeled centrally using Prisma (`prisma/schema.prisma`).

**Main Domain Models:**

  - **`Category`**: A self-referencing tree model (`parentId` cascading down). Includes an emoji, slug, sorting order, and descriptive text. Nested deletion cascades natively via PostgreSQL.
  - **`Item` (Tools)**: Belongs directly to a `Category`. Stores external URL links, preview images, descriptions, and a `Badge` enum mapping state (like `popular`, `recommended`, etc.).
  - **`Document`**: The shell for rich-text guides. Subject to an XOR constraints—it belongs strictly to either an `Item` or a `Category`.
  - **`DocumentBlock`**: Sequential blocks storing JSON representations from BlockNote. Strongly tied to a `Document` via cascading delete.

**Authentication Models (Better Auth):**

  - **`User`**: Core user accounts based off Google Account sync.
  - **`Session`**: Active authentication sessions mapped to users with tight expiration constraints.
  - **`Account`**: Tracks the associated Google OAuth relationship tokens for a specific User.
  - **`Verification`**: Base Better Auth requirement.

*Database indexes are aggressively applied to `[parentId]`, `[categoryId]`, and `slugs` to optimize deeply nested queries across the database system.*

## Running the Application

### 1\. Running Locally (Without Docker)

1.  **Install dependencies:**
    ```bash
    npm install
    ```
2.  **Setup your database & Prisma:** Ensure your local PostgreSQL is running and update `DATABASE_URL` in `.env`. Then sync the schema:
    ```bash
    npx prisma generate
    npx prisma db push
    ```
3.  **Start the development server:**
    ```bash
    npm run dev
    ```

### 2\. Running with Docker (Recommended)

This approach handles both the Node.js environment and PostgreSQL out-of-the-box using the provided `docker-compose.yml`.

1.  **Spin up the stack:**

    ```bash
    docker compose up --build -d
    ```

    *The `app` container's entrypoint script will automatically wait for the database, perform `npx prisma generate`, apply schema migrations, check if the database is empty, and **automatically apply the seed data** before starting the Next.js server.*

2.  **Shutdown operations:**
    To gracefully stop the containers (data persists in the Docker volume):

    ```bash
    docker compose down
    ```

    *To wipe the database completely and start fresh, use `docker compose down -v` to drop the underlying database volume.*

### 3\. Database Seeding & Data Management

**Generating a New Seed File**
If you have modified the database locally (e.g., added new categories or tools via the Admin Panel) and want to save this state as the new default baseline, you can extract the data into `prisma/seed-data.sql`. Run this command from the root of your project:

```bash
docker run --rm \
  -v "$(pwd)":/backup \
  postgres:16 \
  pg_dump \
    --column-inserts \
    --disable-triggers \
    --data-only \
    --no-owner \
    --no-privileges \
    "postgres://<USER>:<PASSWORD>@host.docker.internal:5432/<DB_NAME>" \
    > prisma/seed-data.sql
```

*Note: This command deliberately uses `--column-inserts` and `--disable-triggers` to prevent foreign-key constraint violations and column-order mismatches when restoring the relational data later.*

**Applying the Seed Manually**
If you are running the app without Docker and need to populate your local PostgreSQL database with the seed data, you can run:

```bash
psql "$DATABASE_URL" -f prisma/seed-data.sql
```

### Quick Access Links

  - **Public Portal**: [http://localhost:3000](https://www.google.com/search?q=http://localhost:3000)
  - **Admin Management**: [http://localhost:3000/admin](https://www.google.com/search?q=http://localhost:3000/admin) (Automatically redirects to `/admin/login` for authentication handling)

## Project Architecture

### Folder Structure

  - **`app/`**: Contains the Next.js App Router topology. Defines layout boundaries, global views, category islands, and the protected `/admin` route scope.
  - **`components/`**: Client and Server React components. Most notably contains the admin UI tree manager and CRUD popup forms (`CategoryPopup`, `ToolPopup`, `DocumentPopup`).
  - **`lib/`**: Central configuration files serving shared backend infrastructure (e.g., Better Auth config mapping `lib/auth.ts`, global singleton instance of Prisma Client via `lib/prisma.ts`).
  - **`prisma/`**: Database design workspace. Houses the `schema.prisma` file and isolated active migration tracks natively.
  - **`store/`**: Configuration bounds for Redux Toolkit globally tracking non-persistent admin client-side state maps (like expanded tree arrays).

### Architectural Decisions

  - **App Router Paradigm**: Extensive use of Server Components for high-performance data querying natively resolving down the `Category` tree tree-graph, with targeted injections of Client Components structurally bounded where interactivity is explicitly needed (Document editor, Popups, Admin tree state handling).
  - **Administration Ecosystem**: A robust management system rendered cleanly client-side utilizing recursively nested tree views completely built under `/admin`.
  - **Document Management**: Built uniquely to synchronize JSON block representations actively against the database immediately from the `BlockNote` editor into raw `DocumentBlock` entities to prevent payload bloat.

## Features & Functionality

  - **Deeply Nestable Categories**: Infinite hierarchy UI allowing complex parent-child pathing mapping out the AI pipeline structure.
  - **Smart Tool Integration**: Whenever an admin pastes an external URL into the tool creator, the system uses `cheerio` on the backend to actively fetch Open Graph metadata automatically (populating the Tool's image, title, and external description accurately).
  - **Notion-Style Editing**: Native integration of the BlockNote editor inside the admin DocumentPopup for easy drafting, removing traditional markdown limitations and offering WYSIWYG capabilities natively.
  - **Secure Authentication Layer**:
      - Leverages Google OAuth strictly via Better Auth engine.
      - Hardened domain restrictions limits login access solely and purely to corporate users ending with `@codeit.pro`.
      - `/admin` is robustly shielded edge-to-edge via routing middleware and strict backend active-session validation checks.
  - **Glassmorphism Design**: Unified UI/UX interface emphasizing blurred backdrops, soft transparencies, dark glass frames, and dynamic gradient lighting to explicitly align with future-facing premium AI tooling aesthetics.

## API Documentation

The application actively bypasses complex generic API endpoint layers by directly leveraging Next.js internal edge constructs:

  - **Server Actions** (`app/admin/actions.ts`): Wholly replaces standard REST routes for data mutations. All Admin CRUD operations (creating Categories, modifying Tools, saving document blocks) are defined universally as asynchronous Node functions securely verifying Better Auth sessions *before* initiating complex `Prisma` transactions.
  - **Auth Routes (`/api/auth/[...all]`)**: A fully managed internal dynamic routing block securely handled by Better Auth server mechanics to manage standard state-exchange flows, secure token validation, and OAuth Google callbacks elegantly without internal footprint bloat.
  - **Data Fetching**: Pure Server-Side React components utilize direct `lib/prisma.ts` nested-querying inherently bypassing `fetch()`. Yields natively typesafe schema structures directly injected into the client visual layer exactly as constructed. No internal REST OpenAPI layer specification is consequently needed or constructed.
