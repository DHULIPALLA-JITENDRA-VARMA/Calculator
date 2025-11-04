// Calculator logic (stateful, no eval)
(function(){
  const display = document.getElementById('display');
  const buttons = document.querySelector('.button-grid');
  const dynamicToggle = document.getElementById('dynamic-bg-toggle');
  const body = document.body;
  const subDisplay = document.getElementById('sub-display');

  const State = {
    displayValue: '0',
    firstOperand: null,
    operator: null,
    waitingForSecond: false
  };

  function updateDisplay(){
    display.textContent = State.displayValue;
    // update sub-display with expression (first operand + operator + current input)
    if(!subDisplay) return;
    let expr = '';
    if(State.firstOperand != null){
      expr += formatForDisplay(State.firstOperand);
      if(State.operator){
        expr += ' ' + operatorSymbol(State.operator);
        if(!State.waitingForSecond){
          expr += ' ' + State.displayValue;
        }
      }
    } else {
      expr = '';
    }
    // if subDisplay currently shows the completed expression (ends with '='), keep it until user starts a new action
    if(subDisplay.textContent && String(subDisplay.textContent).trim().endsWith('=')){
      // keep existing
    } else {
      subDisplay.textContent = expr;
    }
  }

  function operatorSymbol(op){
    switch(op){
      case '*': return '×';
      case '/': return '÷';
      case '+': return '+';
      case '-': return '−';
    }
    return op || '';
  }

  function formatForDisplay(n){
    if(n === null || n === undefined) return '';
    const v = roundAccurately(Number(n), 12);
    if(!Number.isFinite(v)) return String(v);
    return Number.isInteger(v) ? String(v) : String(v);
  }

  function inputDigit(digit){
    // if previous result was shown (subDisplay ends with '='), start fresh
    if(subDisplay && String(subDisplay.textContent).trim().endsWith('=')){
      subDisplay.textContent = '';
      State.displayValue = '0';
      State.firstOperand = null;
      State.operator = null;
      State.waitingForSecond = false;
    }
    if(State.waitingForSecond){
      State.displayValue = digit;
      State.waitingForSecond = false;
    } else {
      State.displayValue = State.displayValue === '0' ? digit : State.displayValue + digit;
    }
  }

  function inputDecimal(){
    if(subDisplay && String(subDisplay.textContent).trim().endsWith('=')){
      subDisplay.textContent = '';
      State.displayValue = '0';
      State.firstOperand = null;
      State.operator = null;
      State.waitingForSecond = false;
    }
    if(State.waitingForSecond){
      State.displayValue = '0.';
      State.waitingForSecond = false;
      return;
    }
    if(!State.displayValue.includes('.')){
      State.displayValue += '.';
    }
  }

  function handleOperator(nextOperator){
    const inputValue = parseFloat(State.displayValue);

    if(State.operator && State.waitingForSecond){
      State.operator = nextOperator; // replace operator
      return;
    }

    if(State.firstOperand == null && !Number.isNaN(inputValue)){
      State.firstOperand = inputValue;
    } else if(State.operator){
      const result = performCalculation(State.firstOperand, inputValue, State.operator);
      State.displayValue = String(Number.isFinite(result) ? roundAccurately(result, 12) : 'Error');
      State.firstOperand = Number(State.displayValue);
    }

    State.waitingForSecond = true;
    State.operator = nextOperator;
  }

  function performCalculation(a, b, operator){
    switch(operator){
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? NaN : a / b;
    }
    return b;
  }

  function roundAccurately(number, places){
    return parseFloat(Number(number.toFixed(places)));
  }

  function clearAll(){
    State.displayValue = '0';
    State.firstOperand = null;
    State.operator = null;
    State.waitingForSecond = false;
    if(subDisplay) subDisplay.textContent = '';
  }

  function deleteLast(){
    // if showing completed expression, clear it first
    if(subDisplay && String(subDisplay.textContent).trim().endsWith('=')){
      subDisplay.textContent = '';
      State.displayValue = '0';
      State.firstOperand = null;
      State.operator = null;
      State.waitingForSecond = false;
      return;
    }
    if(State.waitingForSecond){
      // if just pressed operator, pressing delete should clear operator state
      State.operator = null;
      State.waitingForSecond = false;
      State.displayValue = String(State.firstOperand ?? '0');
      State.firstOperand = null;
      return;
    }
    if(State.displayValue.length === 1){
      State.displayValue = '0';
    } else {
      State.displayValue = State.displayValue.slice(0, -1);
    }
  }

  function toggleSign(){
    if(subDisplay && String(subDisplay.textContent).trim().endsWith('=')){
      subDisplay.textContent = '';
      State.firstOperand = null;
      State.operator = null;
      State.waitingForSecond = false;
      State.displayValue = '0';
    }
    if(State.displayValue === '0') return;
    if(State.displayValue.startsWith('-')){
      State.displayValue = State.displayValue.slice(1);
    } else {
      State.displayValue = '-' + State.displayValue;
    }
  }

  function percent(){
    const val = parseFloat(State.displayValue);
    State.displayValue = String(roundAccurately(val / 100, 12));
  }

  buttons.addEventListener('click', function(e){
    const target = e.target;
    if(!target.matches('button')) return;
    // ripple animation
    if(target.classList.contains('ripple')){
      target.classList.remove('animate');
      void target.offsetWidth;
      target.classList.add('animate');
      setTimeout(()=>target.classList.remove('animate'),600);
    }
    const action = target.dataset.action;

    if(action === 'digit'){
      inputDigit(target.dataset.value);
      updateDisplay();
      return;
    }
    if(action === 'decimal'){
      inputDecimal();
      updateDisplay();
      return;
    }
    if(action === 'operator'){
      handleOperator(target.dataset.value);
      updateDisplay();
      return;
    }
    if(action === 'equals'){
      // treat equals as operator with null next
      if(State.operator && !State.waitingForSecond){
        const inputValue = parseFloat(State.displayValue);
        const result = performCalculation(State.firstOperand ?? 0, inputValue, State.operator);
        State.displayValue = String(Number.isFinite(result) ? roundAccurately(result, 12) : 'Error');
        // show full expression with equals briefly in sub-display
        if(subDisplay){
          subDisplay.textContent = `${formatForDisplay(State.firstOperand ?? 0)} ${operatorSymbol(State.operator)} ${formatForDisplay(inputValue)} =`;
        }
        State.firstOperand = null;
        State.operator = null;
        State.waitingForSecond = false;
        updateDisplay();
        // visual feedback and background change
        pulseDisplay();
        applyDynamicBackground();
      }
      return;
    }
    if(action === 'clear'){
      clearAll(); updateDisplay(); return;
    }
    if(action === 'delete'){
      deleteLast(); updateDisplay(); return;
    }
    if(action === 'toggle-sign'){
      toggleSign(); updateDisplay(); return;
    }
    if(action === 'percent'){
      percent(); updateDisplay(); return;
    }
  });

  // generic pulse on display when equals or compute
  function pulseDisplay(){
    display.classList.add('pulse','glow');
    setTimeout(()=>display.classList.remove('pulse'),520);
  }

  // decide theme based on the numeric value shown
  function applyDynamicBackground(){
    if(!dynamicToggle || !dynamicToggle.checked) return;
    const txt = State.displayValue;
    const val = Number(txt);
    // clear previous
    body.classList.remove('bg-warm','bg-cool','bg-neutral');
    // pick theme
    if(txt === 'Error' || Number.isNaN(val)){
      body.classList.add('bg-neutral');
      setAccentGlow('#8888aa');
      return;
    }
    if(val > 100){
      body.classList.add('bg-warm');
      setAccentGlow('#ff7a45');
    } else if(val >= 0){
      body.classList.add('bg-neutral');
      setAccentGlow('#ffd700');
    } else {
      body.classList.add('bg-cool');
      setAccentGlow('#00aaff');
    }
    // ensure display glow uses accent variable
    display.classList.add('glow');
  }

  function setAccentGlow(color){
    // create a CSS var used by display glow
    document.documentElement.style.setProperty('--accent-glow', color);
  }

  // keyboard support
  window.addEventListener('keydown', function(e){
    // allow numbers and operators
    if(e.key >= '0' && e.key <= '9'){
      inputDigit(e.key);
      updateDisplay();
      e.preventDefault();
      return;
    }
    if(e.key === '.' || e.key === ','){
      inputDecimal(); updateDisplay(); e.preventDefault(); return;
    }
    if(e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/'){
      handleOperator(e.key); updateDisplay(); e.preventDefault(); return;
    }
    if(e.key === 'Enter'){
      // equals
      if(State.operator && !State.waitingForSecond){
        const inputValue = parseFloat(State.displayValue);
        const result = performCalculation(State.firstOperand ?? 0, inputValue, State.operator);
        State.displayValue = String(Number.isFinite(result) ? roundAccurately(result, 12) : 'Error');
        if(subDisplay){
          subDisplay.textContent = `${formatForDisplay(State.firstOperand ?? 0)} ${operatorSymbol(State.operator)} ${formatForDisplay(inputValue)} =`;
        }
        State.firstOperand = null;
        State.operator = null;
        State.waitingForSecond = false;
        updateDisplay();
      }
      e.preventDefault();
      return;
    }
    if(e.key === 'Backspace'){
      deleteLast(); updateDisplay(); e.preventDefault(); return;
    }
    if(e.key === 'Escape'){
      clearAll(); updateDisplay(); e.preventDefault(); return;
    }
  });

  // attach dynamic toggle listener to update background on change
  if(dynamicToggle){
    dynamicToggle.addEventListener('change', function(){
      if(!dynamicToggle.checked){
        body.classList.remove('bg-warm','bg-cool','bg-neutral');
        display.classList.remove('glow');
      } else {
        applyDynamicBackground();
      }
    });
  }

  // initialize
  updateDisplay();
  // set initial background based on default value
  applyDynamicBackground();
})();