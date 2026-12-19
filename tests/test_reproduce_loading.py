"""Reproduction must never hold up a calculation or publish an old result."""
from test_input_validation import BrowserTestCase


class DeferredCodeTests(BrowserTestCase):
    def setUp(self):
        super().setUp()
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.requests = []
        self.page.on("request", lambda r: self.requests.append(r.url))

    def open_tool(self, path):
        self.page.add_init_script("""window.requestIdleCallback = callback => {
            window.runIdleTask = callback;
        }""")
        self.page.goto(self.base + path)
        self.page.wait_for_function("typeof window.runIdleTask === 'function'")

    def count(self, file):
        return sum('/' + file + '?' in url for url in self.requests)

    def test_idle_only_fetches_current_family(self):
        self.open_tool('/en/tamano-muestral-anova.html')
        self.assertEqual(self.count('reproduce-sample-sizes.js'), 0)
        self.assertTrue(self.page.locator('.reproduce-copy').is_disabled())
        self.page.evaluate('runIdleTask()')
        self.page.locator('#reproduce-code code').wait_for()
        self.assertIn('groups <-', self.page.locator('#reproduce-code code').inner_text())
        self.assertEqual(self.count('reproduce-sample-sizes.js'), 1)
        self.assertEqual(self.count('reproduce-tests.js'), 0)

    def test_click_before_idle_preserves_last_calculated_inputs(self):
        page = self.page
        self.open_tool('/contraste-hipotesis-medias-apareadas.html')
        self.assertEqual(self.count('reproduce-tests.js'), 0)
        waiting = []
        page.route('**/reproduce-tests.js?*', lambda route: waiting.append(route))
        with page.expect_request('**/reproduce-tests.js?*'):
            page.locator('#reproduce-tab-python').click()
        self.fill(n=42)
        page.locator('#calcBtn').click()
        self.assertTrue(page.locator('#result').is_visible())
        self.fill(n=73)
        self.assertTrue(page.locator('.reproduce-stale').is_visible())
        self.assertEqual(len(waiting), 1)
        waiting[0].continue_()
        page.locator('#reproduce-code code').wait_for()
        text = page.locator('#reproduce-code code').inner_text()
        self.assertIn('n = 42', text)
        self.assertNotIn('n = 73', text)
        self.assertTrue(page.locator('.reproduce-stale').is_visible())
        page.evaluate('runIdleTask()')
        self.assertEqual(self.count('reproduce-tests.js'), 1)

    def test_invalid_input_cancels_pending_result(self):
        page = self.page
        self.open_tool('/normal.html')
        waiting = []
        page.route('**/reproduce-distributions.js?*', lambda route: waiting.append(route))
        with page.expect_request('**/reproduce-distributions.js?*'):
            page.locator('.calculate-btn').click()
        # The plot can finish while the R/Python download is still pending.
        page.wait_for_function("!!Chart.getChart('chart')")
        self.assert_chart()
        self.fill(param2=0)
        page.locator('.calculate-btn').click()
        self.assert_error()
        waiting[0].continue_()
        page.wait_for_function("typeof ReproduceCode.generate === 'function'")
        self.assertFalse(page.locator('#reproduce-code').is_visible())

    def test_generator_failure_and_retry(self):
        page = self.page
        self.open_tool('/en/intervalo-confianza-media.html')
        page.route('**/reproduce-intervals.js?*', lambda r: r.abort(), times=1)
        page.evaluate('runIdleTask()')
        page.wait_for_function("document.querySelector('.reproduce-status').textContent.includes('retry')")
        self.assertTrue(page.locator('.reproduce-copy').is_disabled())
        page.locator('#reproduce-tab-python').click()
        page.locator('#reproduce-code code').wait_for()
        self.assertIn('import', page.locator('#reproduce-code code').inner_text())
        self.assertTrue(page.locator('.reproduce-copy').is_enabled())
        self.assertEqual(self.count('reproduce-intervals.js'), 2)

    def test_idle_fallback_and_nested_simulator(self):
        page = self.page
        page.add_init_script('delete window.requestIdleCallback')
        page.goto(self.base + '/en/simulaciones/simulador-errores-tipo-i-ii.html')
        page.locator('#reproduce-code code').wait_for()
        self.assertIn('delta <-', page.locator('#reproduce-code code').inner_text())
        self.assertEqual(self.count('reproduce-simulations.js'), 1)
        self.assertEqual(self.count('reproduce-simulation-plots.js'), 1)
