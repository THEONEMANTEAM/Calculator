(function () {
  /* ---------------- shared state ---------------- */
  const expressionEl = document.getElementById('expression');
  const resultEl = document.getElementById('result');
  const indDeg = document.getElementById('ind-deg');
  const indRad = document.getElementById('ind-rad');
  const ind2nd = document.getElementById('ind-2nd');
  const indM = document.getElementById('ind-m');
  const angleToggleBtn = document.getElementById('angleToggle');

  let expression = '';
  let angleMode = 'DEG';
  let secondMode = false;
  let hasResult = false;
  let lastResult = 0;
  let memoryVal = 0;

  function formatNumber(n) {
    if (typeof n !== 'number' || !isFinite(n)) {
      if (n === Infinity) return '∞';
      if (n === -Infinity) return '-∞';
      return 'Error';
    }
    if (Number.isInteger(n)) return n.toString();
    const rounded = parseFloat(n.toPrecision(10));
    return rounded.toString();
  }

  function prettify(expr) {
    return expr.replace(/pi/g, 'π');
  }

  function render() {
    expressionEl.textContent = prettify(expression) || '0';
  }

  function updateIndicators() {
    indDeg.classList.toggle('on', angleMode === 'DEG');
    indRad.classList.toggle('on', angleMode === 'RAD');
    ind2nd.classList.toggle('on', secondMode);
    indM.classList.toggle('on', memoryVal !== 0);
    if (angleToggleBtn) angleToggleBtn.textContent = angleMode;
  }

  /* ---------------- evaluation ---------------- */
  function buildScope() {
    const toRad = (x) => (angleMode === 'DEG' ? (x * Math.PI) / 180 : x);
    const toDeg = (x) => (angleMode === 'DEG' ? (x * 180) / Math.PI : x);
    return {
      sin: (x) => Math.sin(toRad(x)),
      cos: (x) => Math.cos(toRad(x)),
      tan: (x) => Math.tan(toRad(x)),
      asin: (x) => toDeg(Math.asin(x)),
      acos: (x) => toDeg(Math.acos(x)),
      atan: (x) => toDeg(Math.atan(x)),
      sinh: Math.sinh,
      cosh: Math.cosh,
      tanh: Math.tanh,
      asinh: Math.asinh,
      acosh: Math.acosh,
      atanh: Math.atanh,
      log: (x) => Math.log10(x),
      ln: (x) => Math.log(x),
      exp: (x) => Math.exp(x),
      sqrt: (x) => Math.sqrt(x),
      pi: Math.PI,
      e: Math.E,
    };
  }

  function preprocess(expr) {
    return expr.replace(/(\d+(\.\d+)?)%/g, '($1/100)');
  }

  function evaluate() {
    if (!expression) return;
    try {
      const scope = buildScope();
      const clean = preprocess(expression);
      const value = math.evaluate(clean, scope);
      if (typeof value === 'number') {
        resultEl.textContent = formatNumber(value);
        lastResult = value;
      } else {
        resultEl.textContent = math.format(value, { precision: 10 });
        lastResult = 0;
      }
      hasResult = true;
    } catch (err) {
      resultEl.textContent = 'Error';
      hasResult = true;
    }
  }

  function clearAll() {
    expression = '';
    hasResult = false;
    resultEl.textContent = '0';
    render();
  }

  function backspace() {
    if (hasResult) {
      clearAll();
      return;
    }
    expression = expression.slice(0, -1);
    render();
  }

  function append(val) {
    if (hasResult) {
      const isOperator = /^[+\-*/^]$/.test(val);
      expression = isOperator ? lastResult.toString() + val : val;
      hasResult = false;
    } else {
      expression += val;
    }
    render();
  }

  /* ---------------- key bindings ---------------- */
  document.querySelectorAll('.key[data-key]').forEach((btn) => {
    btn.addEventListener('click', () => append(btn.dataset.key));
  });

  document.querySelectorAll('.key[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if (action === 'clear') clearAll();
      else if (action === 'back') backspace();
      else if (action === 'equals') evaluate();
      else if (action === 'angle-toggle') {
        angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
        updateIndicators();
      } else if (action === 'second-toggle') {
        secondMode = !secondMode;
        updateIndicators();
        applySecondMode();
      } else if (action === 'mc') {
        memoryVal = 0;
        updateIndicators();
      } else if (action === 'mr') {
        append(memoryVal.toString());
      } else if (action === 'm-plus') {
        memoryVal += parseFloat(resultEl.textContent) || 0;
        updateIndicators();
      } else if (action === 'm-minus') {
        memoryVal -= parseFloat(resultEl.textContent) || 0;
        updateIndicators();
      }
    });
  });

  /* ---------------- 2nd-function swap ---------------- */
  const swapKeys = document.querySelectorAll('[data-primary][data-secondary]');
  swapKeys.forEach((btn) => {
    btn.dataset.key = btn.dataset.primary;
  });
  function applySecondMode() {
    swapKeys.forEach((btn) => {
      const useSecond = secondMode;
      btn.dataset.key = useSecond ? btn.dataset.secondary : btn.dataset.primary;
      btn.textContent = useSecond ? btn.dataset.label2 : btn.dataset.label;
    });
  }

  /* ---------------- mode tabs ---------------- */
  document.querySelectorAll('.mode-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.mode-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const mode = tab.dataset.mode;
      document.querySelectorAll('.panel').forEach((p) => {
        p.classList.toggle('hidden', p.dataset.panel !== mode);
      });
      if (mode === 'matrix') {
        renderMatrixInputs('matrixA', matrixSize);
        renderMatrixInputs('matrixB', matrixSize);
      }
    });
  });

  /* ---------------- keyboard support ---------------- */
  document.addEventListener('keydown', (e) => {
    const activeMode = document.querySelector('.mode-tab.active').dataset.mode;
    if (activeMode !== 'basic' && activeMode !== 'scientific') return;
    if (/^[0-9+\-*/.()^!]$/.test(e.key)) {
      append(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
      evaluate();
      e.preventDefault();
    } else if (e.key === 'Backspace') {
      backspace();
    } else if (e.key === 'Escape') {
      clearAll();
    }
  });

  /* ---------------- matrix panel ---------------- */
  let matrixSize = 2;

  function renderMatrixInputs(containerId, size) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    container.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    for (let i = 0; i < size * size; i++) {
      const input = document.createElement('input');
      input.type = 'number';
      input.className = 'matrix-cell';
      input.value = '0';
      container.appendChild(input);
    }
  }

  function readMatrix(containerId, size) {
    const inputs = document.querySelectorAll(`#${containerId} .matrix-cell`);
    const values = Array.from(inputs).map((i) => parseFloat(i.value) || 0);
    const matrix = [];
    for (let r = 0; r < size; r++) {
      matrix.push(values.slice(r * size, (r + 1) * size));
    }
    return matrix;
  }

  function renderMatrixResult(value) {
    const out = document.getElementById('matrixResult');
    if (Array.isArray(value)) {
      out.innerHTML = value
        .map(
          (row) =>
            `<div class="matrix-result-row">${row
              .map((v) => `<span>${formatNumber(v)}</span>`)
              .join('')}</div>`
        )
        .join('');
    } else {
      out.innerHTML = `<div class="matrix-result-scalar">${formatNumber(value)}</div>`;
    }
  }

  document.querySelectorAll('.size-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      matrixSize = parseInt(btn.dataset.size, 10);
      document.querySelectorAll('.size-btn').forEach((b) => b.classList.toggle('active', b === btn));
      renderMatrixInputs('matrixA', matrixSize);
      renderMatrixInputs('matrixB', matrixSize);
      document.getElementById('matrixResult').innerHTML = '';
    });
  });

  document.querySelectorAll('[data-matrix-op]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const op = btn.dataset.matrixOp;
      if (op === 'clear') {
        renderMatrixInputs('matrixA', matrixSize);
        renderMatrixInputs('matrixB', matrixSize);
        document.getElementById('matrixResult').innerHTML = '';
        return;
      }
      try {
        const A = readMatrix('matrixA', matrixSize);
        const B = readMatrix('matrixB', matrixSize);
        let res;
        switch (op) {
          case 'add':
            res = math.add(A, B);
            break;
          case 'sub':
            res = math.subtract(A, B);
            break;
          case 'mul':
            res = math.multiply(A, B);
            break;
          case 'transA':
            res = math.transpose(A);
            break;
          case 'transB':
            res = math.transpose(B);
            break;
          case 'detA':
            res = math.det(A);
            break;
          case 'detB':
            res = math.det(B);
            break;
          case 'invA':
            res = math.inv(A);
            break;
          case 'invB':
            res = math.inv(B);
            break;
        }
        renderMatrixResult(res);
      } catch (err) {
        document.getElementById('matrixResult').innerHTML = `<div class="matrix-error">${err.message}</div>`;
      }
    });
  });

  renderMatrixInputs('matrixA', matrixSize);
  renderMatrixInputs('matrixB', matrixSize);

  /* ---------------- statistics panel ---------------- */
  document.getElementById('statsCompute').addEventListener('click', () => {
    const raw = document.getElementById('statsInput').value;
    const nums = raw
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => !isNaN(n));
    const out = document.getElementById('statsResult');
    if (nums.length === 0) {
      out.innerHTML = '<div class="matrix-error">Enter at least one number</div>';
      return;
    }
    const mean = math.mean(nums);
    const median = math.median(nums);
    let mode;
    try {
      mode = math.mode(nums);
    } catch (e) {
      mode = [];
    }
    const sum = math.sum(nums);
    const range = Math.max(...nums) - Math.min(...nums);
    const variance = nums.length > 1 ? math.variance(nums) : 0;
    const std = nums.length > 1 ? math.std(nums) : 0;

    out.innerHTML = `
      <div class="stat-row"><span>Count</span><span>${nums.length}</span></div>
      <div class="stat-row"><span>Sum</span><span>${formatNumber(sum)}</span></div>
      <div class="stat-row"><span>Mean</span><span>${formatNumber(mean)}</span></div>
      <div class="stat-row"><span>Median</span><span>${formatNumber(median)}</span></div>
      <div class="stat-row"><span>Mode</span><span>${
        Array.isArray(mode) && mode.length ? mode.map(formatNumber).join(', ') : '—'
      }</span></div>
      <div class="stat-row"><span>Range</span><span>${formatNumber(range)}</span></div>
      <div class="stat-row"><span>Variance</span><span>${formatNumber(variance)}</span></div>
      <div class="stat-row"><span>Std Dev</span><span>${formatNumber(std)}</span></div>
    `;
  });

  document.getElementById('combosCompute').addEventListener('click', () => {
    const n = parseInt(document.getElementById('combN').value, 10);
    const r = parseInt(document.getElementById('combR').value, 10);
    const out = document.getElementById('combosResult');
    if (isNaN(n) || isNaN(r) || n < 0 || r < 0 || r > n) {
      out.innerHTML = '<div class="matrix-error">Enter valid n ≥ r ≥ 0</div>';
      return;
    }
    try {
      const fact = math.factorial(n);
      const nPr = math.permutations(n, r);
      const nCr = math.combinations(n, r);
      out.innerHTML = `
        <div class="stat-row"><span>n!</span><span>${formatNumber(fact)}</span></div>
        <div class="stat-row"><span>P(n, r)</span><span>${formatNumber(nPr)}</span></div>
        <div class="stat-row"><span>C(n, r)</span><span>${formatNumber(nCr)}</span></div>
      `;
    } catch (err) {
      out.innerHTML = `<div class="matrix-error">${err.message}</div>`;
    }
  });

  /* ---------------- init ---------------- */
  updateIndicators();
  render();
})();
