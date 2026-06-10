# Agent Instructions — Playwright + TypeScript E2E Project

## 🎯 Project Purpose

End-to-end test automation for a web-based system using **Playwright** and **TypeScript**, prioritizing **maintainability**, **clarity**, and **performance**.

## 🧱 Project Structure

All source code lives under `src/` (per `tsconfig.json`):

```text
src/
├── pages/      # Page Object classes — one per system page/component
├── tests/      # Test specs (*.spec.ts), grouped by feature
├── data/       # Test data, constants, and environment config
├── fixtures/   # Custom Playwright fixtures (extend base `test`)
├── helpers/    # Shared helpers (API clients, date/format utils, etc.)
└── types/      # Shared TypeScript types and interfaces
```

- One Page Object per page/major component; name files `login.page.ts`, `inventory.page.ts`.
- Name test files by feature: `login.spec.ts`, `checkout.spec.ts`.
- Never hardcode secrets — load credentials via `dotenv` / environment variables.
- Keep test data out of specs; import it from `src/data/`.

## ✅ TypeScript Rules

- **All code must be TypeScript** (`.ts`). The project uses strict mode — no `any`, no implicit returns, no unused locals/params.
- Use `import type { ... }` for type-only imports.
- Type all public method signatures on Page Objects (params and return types).
- Prefer `readonly` properties for locators and constants.
- Use `const` assertions and union types over enums for test data variants.
- Run `npm run quality:check` (type-check + Prettier + ESLint) before considering work done; use `npm run quality:fix` to auto-fix.

## 🎭 Playwright Best Practices

### Locators (in priority order)

1. `page.getByRole(...)` — accessible, user-facing, most resilient
2. `page.getByTestId(...)` — when `data-testid` exists
3. `page.getByLabel(...)` / `getByPlaceholder(...)` — for form fields
4. `page.getByText(...)` — only for non-interactive, stable text
5. CSS/XPath — last resort only; never use brittle selectors tied to layout

### Assertions

- Always use **web-first assertions** (`await expect(locator).toBeVisible()`, `toHaveText()`, `toHaveURL()`) — they auto-retry.
- Never assert on raw values pulled with `textContent()`/`inputValue()` when a web-first assertion can do the same job.
- Every test must contain at least one meaningful, specific assertion.

### Waiting & Flakiness

- **Never** use `page.waitForTimeout()` or arbitrary sleeps — rely on auto-waiting and web-first assertions.
- Avoid `networkidle`; wait for a concrete UI signal or response instead (`page.waitForResponse`, `expect(locator).toBeVisible()`).
- Tests must be independent and parallel-safe: no shared mutable state, no dependence on execution order.

### Structure & Reuse

- Use `test.describe` blocks per feature and `test.beforeEach` for common setup.
- Use **custom fixtures** (in `src/fixtures/`) to inject Page Objects and authenticated state — avoid repeating setup in every test.
- Reuse authentication via `storageState` / a setup project instead of logging in through the UI in every test.
- Use `test.step()` to make complex tests readable in reports.

### Page Objects

- Locators are defined once as `readonly` properties in the constructor.
- Expose **behavioral methods** (`login(username, password)`, `addItemToCart(name)`), not raw element getters.
- Page Objects perform actions and return state; **assertions belong in tests**, except dedicated `expect*` helper methods when reused widely.

```typescript
import {type Locator, type Page} from '@playwright/test'

export class LoginPage {
	readonly usernameInput: Locator
	readonly passwordInput: Locator
	readonly loginButton: Locator
	readonly errorMessage: Locator

	constructor(private readonly page: Page) {
		this.usernameInput = page.getByTestId('username')
		this.passwordInput = page.getByTestId('password')
		this.loginButton = page.getByRole('button', {name: 'Login'})
		this.errorMessage = page.getByTestId('error')
	}

	async goto(): Promise<void> {
		await this.page.goto('/')
	}

	async login(username: string, password: string): Promise<void> {
		await this.usernameInput.fill(username)
		await this.passwordInput.fill(password)
		await this.loginButton.click()
	}
}
```

## 🧪 Test Generation Expectations

When asked to "test", "verify", or "assert":

- Generate a complete, runnable test with **Arrange–Act–Assert** structure and proper assertions.
- Give every test a clear, behavior-describing title: `'shows an error when logging in with a locked-out user'`.
- Cover the happy path **and** key negative/edge cases (invalid input, empty state, error messages).
- Reuse existing Page Objects and fixtures before creating new ones; extend them rather than duplicating selectors.
- When generating a Page Object, include reusable action methods — not just selectors.
- For prompts like "optimize this test" — refactor for readability, remove duplication and hard waits, and strengthen weak assertions.

Example skeleton:

```typescript
import {expect, test} from '@playwright/test'
import {LoginPage} from '../pages/login.page.ts'
import {users} from '../data/users.ts'

test.describe('Login', () => {
	test('logs in with valid credentials and lands on the inventory page', async ({
		page,
	}) => {
		const loginPage = new LoginPage(page)
		await loginPage.goto()

		await loginPage.login(users.standard.username, users.standard.password)

		await expect(page).toHaveURL(/inventory/)
		await expect(page.getByTestId('inventory-list')).toBeVisible()
	})
})
```

## 📊 Reporting

- Reporters are configured in `playwright.config.ts`: `list` (console), `html`, and `allure-playwright` (writes to `allure-results/`).
- **HTML report**: `npm run report` (`playwright show-report`).
- **Allure report**: `npm run report:allure` (`allure serve allure-results`) — requires tests to have run first so `allure-results/` exists.
- Report artifacts (`playwright-report/`, `allure-results/`, `test-results/`) are git-ignored — never commit them.
- Use `test.step()` so steps show up clearly in Allure.

## 🐞 Debugging Workflow

When a test fails, debug with evidence — don't guess:

1. **Read the error first**: Playwright errors include the failed locator, expected vs. actual state, and a call log.
2. **Trace Viewer** (preferred): run with `--trace on` and inspect via `npx playwright show-trace` or the HTML report (`npm run report`). Traces include DOM snapshots, network, and console output.
3. **UI Mode**: `npx playwright test --ui` for watch mode with time-travel debugging.
4. **Headed/Debug**: `npx playwright test --debug` to step through with the Playwright Inspector.
5. Use the **Playwright MCP browser tools** to reproduce the scenario live, inspect snapshots, and validate locators before editing code.
6. Fix the root cause (bad locator, race condition, stale data) — never "fix" flakiness with `waitForTimeout`, retries, or weakened assertions.
7. After fixing, re-run the test multiple times (`--repeat-each=3`) to confirm stability.

## 🔌 MCP & Tooling Usage

- **Playwright MCP / browser tools**: use to explore the app under test, capture accessibility snapshots, and discover robust locators (roles, test IDs) before writing selectors by hand.
- **Context7 MCP**: fetch up-to-date Playwright/TypeScript documentation when unsure about an API — do not rely on possibly stale memorized APIs.
- Prefer accessibility snapshots over screenshots when deriving locators; snapshots show roles and names directly.

## 🧠 Agent Behavior Expectations

- Follow the project's tooling: Prettier formatting (tabs), ESLint rules, strict TypeScript — verify with `npm run quality:check`.
- Before adding a dependency, prefer built-in Playwright capabilities.
- After generating or changing tests, run them (or at minimum `npm run type-check`) and report results.
- Reports: HTML via `npm run report`, Allure via `npm run report:allure`.
- Keep commits and changes focused; do not refactor unrelated code while fixing a test.
