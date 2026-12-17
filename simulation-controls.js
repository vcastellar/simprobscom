(function () {
    'use strict';
    const en = document.documentElement.lang === 'en';
    const pageKind = document.currentScript.dataset.simulation;
    const modulus = 4294967296;

    const generator = ProbLabRandom.create;
    let active = generator(0);
    function begin(buttonId) {
        window.ReproduceCode?.clear();
        const input = document.getElementById(buttonId).closest('.ss-controls').querySelector('.simulation-seed-input');
        const seed = input.value === '' ? crypto.getRandomValues(new Uint32Array(1))[0] : Number(input.value);
        const valid = Number.isInteger(seed) && seed >= 0 && seed < modulus;
        input.setCustomValidity(valid ? '' : (en ? 'Enter an integer from 0 to 4294967295.' : 'Introduce un entero entre 0 y 4294967295.'));
        if (!valid) { input.reportValidity(); return null; }
        active = generator(seed);
        return seed;
    }
    document.addEventListener('DOMContentLoaded', () => {
        if (pageKind === 'errors') return; // This simulator evaluates normal probabilities analytically.
        document.querySelectorAll('main .ss-controls').forEach(controls => {
            const button = controls.querySelector('.calculate-btn');
            if (!button) return;
            const field = document.createElement('div');
            field.className = 'form-group simulation-seed';
            const id = 'simulationSeed-' + button.id;
            field.innerHTML = '<label></label><input class="simulation-seed-input" type="number" min="0" max="4294967295" step="1" inputmode="numeric"><p class="simulation-seed-hint"></p>';
            const label = field.querySelector('label'), input = field.querySelector('input'), hint = field.querySelector('p');
            label.htmlFor = input.id = id;
            label.textContent = en ? 'Random seed (optional)' : 'Semilla aleatoria (opcional)';
            hint.id = id + '-hint'; input.setAttribute('aria-describedby', hint.id);
            hint.textContent = en ? 'Leave blank for a new simulation. Use the same seed and parameters to repeat it.' : 'Déjala vacía para una simulación nueva. Usa la misma semilla y los mismos parámetros para repetirla.';
            input.addEventListener('input', () => input.setCustomValidity(''));
            (button.parentElement.classList.contains('btn-row') ? button.parentElement : button).before(field);
        });
    });
    document.addEventListener('click', e => {
        if (e.target.closest('main .preset-tab')) window.ReproduceCode?.clear();
    }, true);

    window.ReproduceSimulations = {
        begin, generator,
        random: () => active.random(),
        uniform: (a,b) => a+(b-a)*active.random(),
        normal: (mu=0,sigma=1) => active.normal(mu,sigma),
        lognormal: (mu,sigma) => Math.exp(active.normal(mu,sigma)),
        exponential: rate => active.exponential(rate),
        poisson: rate => active.poisson(rate),
        binomial: (n,p) => active.binomial(n,p),
        chisquare: df => active.chisquare(df),
        render(kind, id, o) {
            if (window.ReproduceCode) window.ReproduceCode.request(kind, o, document.getElementById(id));
            else window.ReproduceSimulations.pending = [kind, id, o];
        }
    };
}());
