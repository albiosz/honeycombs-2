# Honeycombs

A mobile-first multiplayer companion app for the `Honeycombs` board game,
currently focused on `The Great Hive`.

Players can:

- create or join a lobby
- mark themselves ready
- reorder player turns before the game starts
- enter turn scores live from multiple devices
- see a shared scoreboard and final results

For current project state and handoff notes, read:

- [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md)
- [ADR index](./docs/adr/README.md)

## Run Locally

1. Install dependencies:

```bash
corepack pnpm install
```

2. Create `.env` from `.env.dist` and set:

```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

3. Make sure the linked Supabase project has:

- anonymous sign-ins enabled
- the migrations in `supabase/migrations/` applied

4. Start the app:

```bash
corepack pnpm dev
```

5. Open the local URL in two browsers or tabs to test multiplayer.

## Useful Commands

```bash
corepack pnpm dev
corepack pnpm test -- --run
corepack pnpm build
```

---

## 🚀 Tech Stack

### Core Framework

- **React 19.1.1** - Latest React with modern features
- **TypeScript 5.9** - Type-safe JavaScript development
- **Vite 7.1** - Fast build tool and development server

### Styling & UI

- **Tailwind CSS 4.1** - Utility-first CSS framework with Vite plugin
- **shadcn/ui** - Reusable component library
- **Lucide React** - Icon library

### Routing & Data Fetching

- **React Router 7.8** - Declarative routing for React
- **TanStack Query 5.85** - Powerful data synchronization for React

### API Integration

- **openapi-fetch** - Type-safe OpenAPI client
- **openapi-generator-cli** - Generate API clients from OpenAPI schemas

### Development Tools

- **ESLint 9.34** - JavaScript/TypeScript linting
- **Prettier 3.6** - Code formatting
- **TypeScript ESLint** - TypeScript-specific linting rules

### Prettier Plugins

- **prettier-plugin-organize-imports** - Auto-organize imports
- **prettier-plugin-tailwindcss** - Sort Tailwind classes

## 📁 Project Structure

```
src/
├── components/
│   └── ui/              # Reusable Atomic UI components (shadcn/ui)
│       ├── button/      # Button component with variants
│       └── input.tsx    # Input component
|       └── ... (basicaly other ui atomic components)
├── lib/
│   └── utils.ts         # Utility functions
├── pages/
│   └── home/            # Home page components
│       └── (-components)/ # Page-specific components
├── main.tsx             # Application entry point
├── index.css            # Global styles
└── vite-env.d.ts        # Vite type definitions
```

## 🧪 Testing

This template uses **Vitest** with **React Testing Library** for comprehensive testing capabilities.

### Testing Stack

- **Vitest 3.2** - Fast unit test framework (Vite-native)
- **React Testing Library 16.3** - Simple and complete testing utilities
- **Jest DOM 6.8** - Custom Jest matchers for DOM assertions
- **jsdom 26.1** - DOM environment for Node.js testing
- **React Router Testing** - Built-in utilities for routing tests

### Running Tests

```bash
# Run all tests once
pnpm test
```

### Test Organization

Tests are organized using the `_test` folder convention within each page/component directory:

```
src/
├── pages/
│   └── home/
│       ├── _test/
│       │   └── home.test.tsx    # Tests for Home component
│       └── Home.tsx
├── components/
│   └── ui/
│       └── button/
│           ├── _test/
│           │   └── button.test.tsx
│           └── button.tsx
```

### Test Configuration

Testing is configured in `vite.config.ts`:

```typescript
test: {
  globals: true,           // Global test functions (describe, it, expect)
  environment: "jsdom",    // Browser-like environment
  setupFiles: ["./src/test-setup.ts"], // Global setup
}
```

### Testing Best Practices

1. **Use data-testid attributes** for reliable element selection:

   ```tsx
   <button data-testid="submit-button">Submit</button>
   ```

2. **Test user interactions** with `@testing-library/user-event`:

   ```typescript
   import userEvent from "@testing-library/user-event";

   it("should handle click events", async () => {
     const user = userEvent.setup();
     render(<MyButton />);

     await user.click(screen.getByRole("button"));
     // Assert expected behavior
   });
   ```

3. **Mock API calls** for isolated testing:

   ```typescript
   import { vi } from "vitest";

   // Mock API function
   vi.mock("@/api/users", () => ({
     getUsers: vi.fn().mockResolvedValue([{ id: 1, name: "John" }]),
   }));
   ```

4. **Test accessibility** with built-in queries:

   ```typescript
   // Prefer semantic queries
   screen.getByRole("button", { name: /submit/i })
   screen.getByLabelText(/email address/i)
   screen.getByText(/welcome/i)
   ```

5. **Clean up after tests** (automatically handled by Testing Library):

   ```typescript
   import { cleanup } from "@testing-library/react";
   import { afterEach } from "vitest";

   afterEach(() => {
     cleanup(); // Usually automatic, but explicit when needed
   });
   ```

## 🎨 UI Components

This template uses **shadcn/ui** with the following configuration:

- **Style:** New York
- **Base Color:** Neutral
- **CSS Variables:** Enabled
- **Icon Library:** Lucide React

### Adding New Components

Use the shadcn/ui CLI to add new components:

```bash
pnpm dlx shadcn@latest add button
pnpm dlx shadcn@latest add dialog
```

## 📡 TanStack Query Usage

This template uses **TanStack Query 5.85** for server state management with specific organizational conventions.


### Best Practices

1. **Naming Convention**: Use descriptive names prefixed with `use`
2. **Query Keys**: Always use the centralized `QueryKeys` enum
3. **Parameters**: Include dynamic parameters in the query key array
4. **Enabled Queries**: Use `enabled` option for conditional queries
5. **Error Handling**: Implement error boundaries or error states in components
6. **Loading States**: Handle loading states appropriately in your UI

## 🔧 Configuration

### Path Aliases

The project uses TypeScript path aliases for cleaner imports:

- `@/components` → `src/components`
- `@/lib` → `src/lib`
- `@/utils` → `src/lib/utils`
- `@/ui` → `src/components/ui`
- `@/hooks` → `src/hooks`

### Tailwind CSS

Tailwind is configured with:

- CSS variables support
- Neutral base color scheme
- Custom component variants via `class-variance-authority`

### API Integration

- OpenAPI schema URL configured via `VITE_API_SCHEMA_URL` environment variable
- Type-safe API client generation
- Automatic TypeScript types for API responses

## 📦 Key Dependencies

| Category       | Package                 | Purpose           |
| -------------- | ----------------------- | ----------------- |
| **Core**       | React, TypeScript, Vite | Foundation        |
| **Styling**    | Tailwind CSS, Radix UI  | UI & Design       |
| **Components** | shadcn/ui, Lucide React | Component Library |
| **Routing**    | React Router            | Navigation        |
| **Data**       | TanStack Query          | Server State      |
| **API**        | openapi-fetch           | Type-safe HTTP    |
| **Testing**    | Vitest                  | Unit Tests        |
| **Dev Tools**  | ESLint, Prettier        | Code Quality      |

## 🌟 Features

- ⚡ **Fast Development** - Vite HMR with React Refresh
- 🎨 **Modern UI** - Tailwind CSS + shadcn/ui components
- 🔒 **Type Safety** - Full TypeScript coverage
- 🎯 **Developer Experience** - ESLint + Prettier + organized imports
- 📱 **Responsive** - Mobile-first design approach
- 🚀 **Production Ready** - Optimized build configuration
- 🔌 **API Ready** - OpenAPI integration with type generation

## 🤝 Contributing

1. Follow the established code style (Prettier + ESLint)
2. Use TypeScript for all new code
3. Follow the component structure in `src/components/ui/`
4. Update this README when adding major dependencies or features
