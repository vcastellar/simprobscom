// Each canvas owns its pending render. Capture the calculation's arguments now,
// but build the datasets only after the numerical result can paint on mobile.
function createResultChart(canvasId, buildConfig) {
    const canvas = document.getElementById(canvasId);
    const mobile = window.matchMedia('(max-width: 768px), (pointer: coarse)');
    let instance;
    let frame;
    let timer;

    function cancel() {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
    }

    function clear() {
        cancel();
        if (instance) {
            instance.destroy();
            instance = null;
        }
        if (canvas) canvas.style.visibility = '';
    }

    function draw(args) {
        try {
            const config = buildConfig(...args);
            if (!config) return clear();
            if (mobile.matches) config.options.animation = false;

            if (instance && instance.config.type !== config.type) clear();
            if (!instance) {
                instance = new Chart(canvas, config);
            } else {
                instance.stop();
                instance.data = config.data;
                instance.options = config.options;
                instance.update(mobile.matches ? 'none' : undefined);
            }
            canvas.style.visibility = '';
        } catch (error) {
            // A plotting failure must not invalidate an already computed result.
            clear();
            console.error('Cannot render ' + canvasId, error);
        }
    }

    function render(...args) {
        if (!canvas || typeof Chart === 'undefined') return;
        cancel();
        if (!mobile.matches) return draw(args);

        // Reserve the space without showing a stale plot alongside new numbers.
        if (instance) canvas.style.visibility = 'hidden';
        frame = requestAnimationFrame(() => {
            timer = setTimeout(() => draw(args), 0);
        });
    }

    return { render, clear };
}
