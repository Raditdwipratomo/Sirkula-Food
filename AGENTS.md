# AI Coding Agent Instructions — SirkulaFood

Before implementing any feature, read `sirkulafood_project_specification (1).md` and follow its MVP scope, data rules, AI behavior, security requirements, and acceptance criteria.

## Product priorities

1. Food Waste Tracker
2. Waste Analytics Dashboard
3. AI Waste Insights using Gemini 2.5 Flash through Google AI Studio Gemini API
4. Circular Waste Management

Do not add marketplace, generic chatbot, image-based weight estimation, IoT, recipe generation, gamification, or messaging integrations unless explicitly requested.

## Engineering rules

- Use React + TypeScript and the existing project structure. Do not replace the stack without a clear reason.
- Use Supabase Auth, PostgreSQL, and RLS for data access. Make Gemini calls through the authenticated Express backend in `server/`.
- Use the `supabase` and `supabase-postgres-best-practices` agent skills whenever working on Supabase, SQL, migrations, or RLS.
- Use `vercel-react-best-practices` for React performance and component decisions; use `frontend-design` when establishing or significantly revising UI; use `web-design-guidelines` for UI/accessibility review; use `webapp-testing` for browser-flow tests when these skills are installed.
- Fetch current official documentation when APIs or platform capabilities may have changed. If Context7 MCP is available, use it for current library documentation.
- Keep SQL/statistical calculations deterministic. The LLM interprets aggregate data and proposes actions; it is not the source of numeric truth.
- Call Google AI Studio Gemini API only from the authenticated backend server. Never expose `GEMINI_API_KEY`, service-role keys, or other secrets in browser code, `VITE_*` variables, logs, screenshots, or committed files.
- Validate user input at the UI and server/database layer. Enforce access with database RLS and server-side authorization, not only frontend route guards.
- Validate structured AI responses before storing or rendering them. Treat model output as untrusted input.
- Do not infer food-safety status from an image or an LLM response. Keep plate leftovers distinct from safe, unserved surplus.
- Do not present synthetic demo data as real research or real impact. Label sample data explicitly.
- Add database changes as migrations. Do not silently change the schema.
- Keep components, data access, validation, metrics, and AI integration modular and testable.
- Include loading, error, empty, and success states for meaningful user actions.
- After a code change, run the relevant lint, typecheck, tests, and build if the project defines them. Report which commands actually ran and any failures; never claim tests passed without running them.

## Working style

- Inspect the existing codebase before editing it.
- Propose a small implementation plan for multi-file changes.
- Implement the smallest complete solution that satisfies the spec.
- Avoid unnecessary dependencies and speculative abstractions.
- If something is ambiguous, choose the simplest safe option and document the assumption.
