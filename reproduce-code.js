(function () {
    'use strict';
    const en = document.documentElement.lang === 'en';
    const T = en ? {
        title: 'Reproduce this calculation', note: 'Code uses the data and method of the displayed result.',
        stale: 'Inputs changed. Recalculate to update the result and code.', copy: 'Copy code', copied: 'Copied',
        failed: 'Could not copy. Select the code and copy it manually.', label: 'Programming language',
        dependencies: 'R: base R, no packages required. Python: install scipy (pip install scipy).',
        summary: 'Reproduces the statistic, p-value and decision from the mean, standard deviation and sample size.'
    } : {
        title: 'Reproducir el cálculo', note: 'El código usa los datos y el método del resultado mostrado.',
        stale: 'Has cambiado los datos. Vuelve a calcular para actualizar el resultado y el código.', copy: 'Copiar código', copied: 'Copiado',
        failed: 'No se pudo copiar. Selecciona el código y cópialo manualmente.', label: 'Lenguaje de programación',
        dependencies: 'R: base R, sin paquetes adicionales. Python: instala scipy (pip install scipy).',
        summary: 'Reproduce el estadístico, el valor p y la decisión a partir de la media, la desviación y el tamaño muestral.'
    };
    const loader = document.currentScript;
    const family = loader.dataset.generator;
    const assets = ['reproduce-' + family];
    if (family === 'simulations') assets.push('reproduce-simulation-plots');
    const downloads = new Map();
    let pending, ready = false, loading = false;
    let root, code, notice, status, copyButton, snippets, language = 'r', fingerprint, resultObserver;
    function fields() {
        return Array.from(document.querySelectorAll('main input, main select, main textarea'),
            e => [e.id, e.value, e.type === 'checkbox' || e.type === 'radio' ? e.checked : null]);
    }
    function select(lang, focus) {
        language = lang;
        root.querySelectorAll('[role=tab]').forEach(button => {
            const active = button.dataset.language === lang;
            button.setAttribute('aria-selected', String(active)); button.tabIndex = active ? 0 : -1;
            if (active && focus) button.focus();
        });
        root.querySelector('[role=tabpanel]').setAttribute('aria-labelledby', 'reproduce-tab-' + lang);
        if (snippets) {
            code.textContent = snippets[lang];
            status.textContent = '';
        }
    }
    function mount(result) {
        if (!root) {
            root = document.createElement('section'); root.className = 'reproduce-code'; root.id = 'reproduce-code';
            root.innerHTML = '<h3 class="reproduce-title"></h3><div class="reproduce-body"><p class="reproduce-note"></p><p class="reproduce-stale" hidden></p><div class="reproduce-toolbar"><div role="tablist"><button type="button" role="tab" id="reproduce-tab-r" aria-controls="reproduce-panel" data-language="r">R</button><button type="button" role="tab" id="reproduce-tab-python" aria-controls="reproduce-panel" data-language="python">Python</button></div><button type="button" class="reproduce-copy"></button></div><div role="tabpanel" id="reproduce-panel" tabindex="0"><pre><code></code></pre></div><p class="reproduce-dependencies"></p><p class="reproduce-status" role="status" aria-live="polite"></p></div>';
            result.after(root);
            root.querySelector('.reproduce-title').textContent = T.title;
            root.querySelector('.reproduce-note').textContent = T.note;
            root.querySelector('[role=tablist]').setAttribute('aria-label', T.label);
            root.querySelector('.reproduce-dependencies').textContent = T.dependencies;
            code = root.querySelector('code'); notice = root.querySelector('.reproduce-stale'); notice.textContent = T.stale;
            status = root.querySelector('.reproduce-status'); copyButton = root.querySelector('.reproduce-copy'); copyButton.textContent = T.copy;
            root.querySelectorAll('[role=tab]').forEach(button => {
                button.addEventListener('click', () => select(button.dataset.language));
                button.addEventListener('keydown', event => {
                    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                    event.preventDefault(); select(event.key === 'Home' ? 'r' : event.key === 'End' ? 'python' : language === 'r' ? 'python' : 'r', true);
                });
            });
            if (family === 'intervals' || family === 'simulations') {
                root.classList.add(family === 'intervals' ? 'confidence-code' : 'simulation-code');
                root.querySelector('[role=tabpanel]').removeAttribute('tabindex');
                root.querySelector('pre').tabIndex = 0;
            }
            root.addEventListener('focusin', () => load(true));
            root.addEventListener('click', () => load(true));
            copyButton.addEventListener('click', async () => {
                const text = code.textContent;
                try { await navigator.clipboard.writeText(text); status.textContent = T.copied; }
                catch (_) { status.textContent = T.failed; }
            });
        }
        resultObserver = new MutationObserver(() => {
            if (/^Error:/.test(result.textContent.trim())) clear();
        });
        resultObserver.observe(result, {childList:true, subtree:true, characterData:true});

        if (root.previousElementSibling !== result) result.after(root);
        root.hidden = false;
        notice.hidden = true;
        select(language);
    }

    function clear() {
        resultObserver?.disconnect();
        if (root) root.hidden = true;
        pending = snippets = null;
    }

    function display() {
        if (!pending) return;
        const {kind, params, inputs} = pending;
        snippets = window.ReproduceCode.generate(kind, params, inputs);
        if (!snippets) return clear();
        pending = null;
        root.querySelector('.reproduce-note').textContent = snippets.note || T.note;
        root.querySelector('.reproduce-dependencies').textContent = snippets.dependencies || T.dependencies;
        copyButton.disabled = false;
        select(language);
    }

    // Only the most recent valid result can be rendered when the download finishes.
    function request(kind, params, result) {
        clear();
        // Intervals update the result element *after* this call. Its text may still
        // describe the previous failed calculation. The observer handles new errors.
        if (!result) return;
        const values = fields();
        fingerprint = JSON.stringify(values);
        const inputs = family === 'tests' ? new Map(values.map(([id, value]) => [id, value])) : null;
        pending = {kind, params: !ready && window.structuredClone ? structuredClone(params) : params, inputs};
        mount(result);
        if (ready) return display();
        code.textContent = '';
        copyButton.disabled = true;
        root.querySelector('.reproduce-dependencies').textContent = '';
        status.textContent = en ? 'Loading code…' : 'Cargando código…';
        if (interactive) load(true);
    }

    function download(name, urgent) {
        if (downloads.has(name)) return downloads.get(name);
        const script = document.createElement('script');
        const url = new URL(name + '.js', loader.src);
        url.search = new URL(loader.src).search;
        script.src = url;
        script.fetchPriority = urgent ? 'high' : 'low';
        const promise = new Promise((resolve, reject) => {
            script.onload = () => {
                const exported = name === 'reproduce-simulation-plots'
                    ? window.ReproduceSimulationPlots : window.ReproduceCode.generate;
                if (typeof exported === 'function') resolve();
                else script.onerror();
            };
            script.onerror = () => {
                downloads.delete(name);
                script.remove();
                reject(new Error(name));
            };
            document.head.append(script);
        });
        downloads.set(name, promise);
        return promise;
    }

    async function load(urgent) {
        if (ready || loading) return;
        loading = true;
        try {
            await Promise.all(assets.map(name => download(name, urgent)));
            ready = true;
        } catch {
            if (pending) status.textContent = en
                ? 'Could not load code. Select R or Python to retry.'
                : 'No se pudo cargar el código. Pulsa R o Python para reintentar.';
            return;
        } finally {
            loading = false;
        }
        display();
    }

    let interactive = false;
    document.addEventListener('click', e => {
        if (e.target.closest('main .calculate-btn, main .mode-tab')) {
            interactive = true;
            clear();
        }
    }, true);
    for (const event of ['input', 'change']) document.addEventListener(event, e => {
        if ((pending || snippets) && e.target.closest('main')) notice.hidden = JSON.stringify(fields()) === fingerprint;
    });

    // Inline calculators can produce their initial result before this deferred script runs.
    const initial = window.ReproduceTests?.pending || window.ReproduceSampleSize?.pending ||
        window.ReproduceIntervals?.pending || window.ReproduceCode?.pending;
    window.ReproduceCode = {
        request, clear, labels: T,
        distribution(o) { request('distribution', o, document.getElementById('result')); },
        mean(o) { request('mean', o, document.getElementById('meanResult')); }
    };
    window.ReproduceTests = {render(kind, id, o) { request(kind, o, document.getElementById(id)); }};
    window.ReproduceIntervals = {render(kind, result, o) { request(kind, o, result); }};
    window.ReproduceSampleSize = {show: request};
    if (window.ReproduceSimulations?.pending) {
        window.ReproduceSimulations.render(...window.ReproduceSimulations.pending);
        delete window.ReproduceSimulations.pending;
    }
    if (initial) {
        if (family === 'tests') window.ReproduceTests.render(...initial);
        else if (family === 'intervals') window.ReproduceIntervals.render(...initial);
        else if (family === 'sample-sizes') window.ReproduceSampleSize.show(...initial);
        else window.ReproduceCode.mean(...initial);
    }
    if (pending && /^Error:/.test(root.previousElementSibling.textContent.trim())) clear();
    window.addEventListener('load', () => {
        const preload = () => load(false);
        if (window.requestIdleCallback) window.requestIdleCallback(preload, {timeout: 2500});
        else setTimeout(preload, 300);
    }, {once: true});
}());
