"""Regression tests for the mobile result/plot sequence and chart reuse."""
from test_input_validation import BrowserTestCase


class ResultChartTests(BrowserTestCase):
    def setUp(self):
        super().setUp()
        self.page.set_viewport_size({"width": 390, "height": 844})

    def test_mobile_paints_result_before_plot_and_uses_latest_calculation(self):
        for lang in ("/", "/en/"):
            self.open(lang, "hypergeometric.html")
            # Two calculations in one task, then a further edit without recalculating.
            state = self.page.evaluate("""() => {
                const n = document.getElementById('param3');
                n.value = 6;
                calculate();
                n.value = 9;
                calculate();
                n.value = 12;
                return [!!document.querySelector('#result .ci-res-main'), !!Chart.getChart('chart')];
            }""")
            self.assertEqual(state, [True, False])
            self.page.wait_for_function("!!Chart.getChart('chart')")
            self.assertEqual(self.page.evaluate("""() => {
                const chart = Chart.getChart('chart');
                return [chart.options.animation, chart.data.datasets[0].data.at(-1).x];
            }"""), [False, 9])

    def test_invalid_result_cancels_already_scheduled_plot(self):
        self.open("/", "normal.html")
        # Invalidate between the animation frame and the queued draw task.
        self.page.evaluate("""() => new Promise(resolve => {
            calculate();
            requestAnimationFrame(() => {
                document.getElementById('param2').value = 0;
                calculate();
                setTimeout(resolve, 0);
            });
        })""")
        self.assert_error()
        self.assertFalse(self.page.evaluate("!!Chart.getChart('chart')"))

    def test_mobile_reuses_chart_on_change_of_hypothesis(self):
        for lang in ("/", "/en/"):
            self.open(lang, "contraste-hipotesis-varianzas.html")
            self.page.wait_for_function("!!Chart.getChart('varianceTestChart')")
            self.page.evaluate("""() => {
                window.originalChart = Chart.getChart('varianceTestChart');
                window.originalData = originalChart.data;
            }""")
            self.page.select_option("#testType", "two")
            self.page.wait_for_function("Chart.getChart('varianceTestChart')?.data !== originalData")
            self.assertTrue(self.page.evaluate("""() =>
                Chart.getChart('varianceTestChart') === originalChart &&
                originalChart.options.animation === false &&
                originalChart.canvas.style.visibility !== 'hidden'
            """))

    def test_desktop_keeps_immediate_animated_plot(self):
        self.page.set_viewport_size({"width": 1280, "height": 900})
        self.open("/", "studentt.html")
        self.assertTrue(self.page.evaluate("""() => {
            calculate();
            const chart = Chart.getChart('chart');
            return !!chart && chart.options.animation !== false;
        }"""))
