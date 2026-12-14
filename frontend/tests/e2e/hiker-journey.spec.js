import { test, expect } from '@playwright/test';

// Requires the seeded database: hiker@shyn.kz is not registered on "Kim-Asar",
// which is full (capacity 3) with one person already waitlisted.
const API_URL = process.env.E2E_API_URL || 'http://localhost:8080';
const HIKER = { email: 'hiker@shyn.kz', password: 'Test1234!' };
const TRIP = 'Kim-Asar';

/** Safety-net cleanup through the API so the test stays repeatable even if it fails midway. */
async function leaveViaApi(request) {
  const login = await request.post(`${API_URL}/api/auth/login`, { data: HIKER });
  if (!login.ok()) return;
  const { token } = await login.json();
  const headers = { Authorization: `Bearer ${token}` };
  const list = await request.get(`${API_URL}/api/trips`, { params: { q: 'Kim' }, headers });
  const trip = (await list.json()).content?.find((t) => t.title === TRIP);
  if (trip?.myStatus) await request.post(`${API_URL}/api/trips/${trip.id}/leave`, { headers });
}

test.describe('Hiker journey', () => {
  test.beforeAll(async ({ request }) => leaveViaApi(request));
  test.afterAll(async ({ request }) => leaveViaApi(request));

  test('hiker joins the waitlist of a full trip, sees it in My Expeditions, then leaves', async ({ page }) => {
    // 1. Log in
    await page.goto('/login');
    await page.getByLabel('Email').fill(HIKER.email);
    await page.getByLabel('Password').fill(HIKER.password);
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(page).toHaveURL(/\/trips$/);
    await expect(page.getByRole('link', { name: 'My Expeditions' })).toBeVisible();

    // 2. Search the catalogue
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Trips' }).click();
    await page.getByRole('searchbox', { name: 'Search' }).fill('Kim');
    await expect(page).toHaveURL(/q=Kim/);
    // Search matches title, region and description, so other trips may appear too.
    await expect(page.getByText(/^catalogue — \d+ exhibits?$/i)).toBeVisible();
    const card = page.getByRole('list', { name: 'Trips' }).getByRole('link', { name: new RegExp(`: ${TRIP}\\.`) });
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute('aria-label', /full — waitlist 1/i);

    // 3. Open the trip and join the waitlist
    await card.click();
    await expect(page.getByRole('heading', { level: 1, name: TRIP })).toBeVisible();
    await expect(page.getByText(/^full — waitlist 1$/i)).toBeVisible();
    await page.getByRole('button', { name: 'Join waitlist' }).click();
    await expect(page.getByRole('status').filter({ hasText: /you are on the waitlist/i })).toHaveText(
      'YOU ARE ON THE WAITLIST — POSITION 2'
    );
    await expect(page.getByText('Added to the waitlist')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Leave waitlist' })).toBeVisible();

    // 4. My Expeditions lists the trip under the waitlist with its position
    await page.getByRole('link', { name: 'My Expeditions' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'My Expeditions' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /^waitlist — 1$/i })).toBeVisible();
    const waitlistTable = page.getByRole('table', { name: 'Waitlisted expeditions' });
    const row = waitlistTable.getByRole('row').filter({ hasText: TRIP });
    await expect(row).toBeVisible();
    await expect(row).toContainText('#2');
    // Not mixed into confirmed expeditions
    await expect(page.getByRole('table', { name: 'Confirmed expeditions' })).not.toContainText(TRIP);

    // 5. Leave again through the confirmation dialog
    await row.getByRole('button', { name: `Leave ${TRIP}` }).click();
    const dialog = page.getByRole('dialog', { name: 'Leave this expedition?' });
    await expect(dialog).toContainText('waitlist position');
    await dialog.getByRole('button', { name: 'Leave' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(`You left "${TRIP}"`)).toBeVisible();
    await expect(page.getByRole('heading', { name: /^waitlist — 0$/i })).toBeVisible();
    await expect(page.getByText('You are not on any waitlist.')).toBeVisible();
  });
});
