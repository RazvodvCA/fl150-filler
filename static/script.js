document.addEventListener('DOMContentLoaded', () => {
  // Constants and Limits
  const LIMIT_HOMES = 10;
  const LIMIT_OTHER_EXP = 25;
  const LIMIT_DEBTS = 50;

  // DOM Elements
  const form = document.getElementById('questionnaire-form');
  const homesContainer = document.getElementById('homes-container');
  const addHomeBtn = document.getElementById('add-home-btn');
  const otherExpensesContainer = document.getElementById('other-expenses-container');
  const addOtherBtn = document.getElementById('add-other-btn');
  const debtsContainer = document.getElementById('debts-container');
  const addDebtBtn = document.getElementById('add-debt-btn');
  const toast = document.getElementById('warning-toast');
  const toastMsg = document.getElementById('toast-msg');

  // Mode Selection
  let currentMode = 'estimated';
  const modeCards = document.querySelectorAll('.mode-card');
  modeCards.forEach(card => {
    card.addEventListener('click', () => {
      modeCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      const radio = card.querySelector('input[type="radio"]');
      radio.checked = true;
      currentMode = radio.value;
      
      // Update form display if needed
      updateModeVisibility();
      calculateTotals();
    });
  });

  // Numeric Input Validation and Sanitization
  function sanitizeNumericInput(inputElement) {
    let originalVal = inputElement.value;
    
    // Check if there are illegal characters (like $, commas, letters, etc.)
    if (/[^0-9.]/.test(originalVal)) {
      showToast('Only digits and dot (.) are allowed. Dollar signs ($), commas (,), and other punctuation are prohibited.');
    }
    
    // Strip everything except digits and dot
    let cleanVal = originalVal.replace(/[^0-9.]/g, '');
    
    // Limit to single dot
    const dotParts = cleanVal.split('.');
    if (dotParts.length > 2) {
      cleanVal = dotParts[0] + '.' + dotParts.slice(1).join('');
    }
    
    // Limit to 2 decimal places if needed
    if (dotParts.length > 1 && dotParts[1].length > 2) {
      cleanVal = dotParts[0] + '.' + dotParts[1].substring(0, 2);
    }
    
    if (inputElement.value !== cleanVal) {
      inputElement.value = cleanVal;
    }
    
    calculateTotals();
  }

  function setupNumericValidation(input) {
    input.addEventListener('input', () => sanitizeNumericInput(input));
    input.addEventListener('keydown', (e) => {
      // Prevent characters directly on keydown if they are comma or dollar sign
      if (e.key === ',' || e.key === '$') {
        e.preventDefault();
        showToast('Commas and dollar signs are prohibited. Use dot (.) for decimals.');
      }
    });
  }

  function showToast(message) {
    toastMsg.textContent = message;
    toast.style.display = 'flex';
    // Hide toast after 3 seconds
    if (window.toastTimeout) {
      clearTimeout(window.toastTimeout);
    }
    window.toastTimeout = setTimeout(() => {
      toast.style.display = 'none';
    }, 4500);
  }

  // --- Dynamic Homes Management ---
  let homeCount = 0;

  function addHomeCard() {
    if (homeCount >= LIMIT_HOMES) {
      showToast(`Limit reached: You can add up to ${LIMIT_HOMES} houses.`);
      return;
    }
    homeCount++;
    const idx = homeCount;
    const isFirst = (idx === 1);
    
    const card = document.createElement('div');
    card.className = 'home-card';
    card.id = `home-card-${idx}`;
    card.dataset.index = idx;
    
    const labelSuffix = isFirst ? '' : ` - home ${idx}`;
    
    card.innerHTML = `
      <div class="home-card-header">
        <div class="home-card-title">
          <span>🏠 House ${idx}${isFirst ? ' (Primary)' : ''}</span>
        </div>
        ${!isFirst ? `<button type="button" class="remove-btn remove-home-btn" data-index="${idx}">❌ Remove House</button>` : ''}
      </div>
      
      <div class="home-type-selector">
        <label class="radio-option">
          <input type="radio" name="home_type_${idx}" value="rent" ${isFirst ? 'checked' : ''} class="home-type-radio"> Rent
        </label>
        <label class="radio-option">
          <input type="radio" name="home_type_${idx}" value="mortgage" ${!isFirst ? 'checked' : ''} class="home-type-radio"> Mortgage
        </label>
      </div>
      
      <div class="form-grid form-grid-3">
        <!-- Rent Section -->
        <div class="form-group rent-group-${idx} full-width">
          <label>Rent Amount${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_rent_amount_${idx}" id="home_rent_amount_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        
        <!-- Mortgage Section -->
        <div class="form-group mortgage-group-${idx}" style="display: none;">
          <label>1st Mortgage Principal${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_mort_1_prin_${idx}" id="home_mort_1_prin_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group mortgage-group-${idx}" style="display: none;">
          <label>1st Mortgage Interest${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_mort_1_int_${idx}" id="home_mort_1_int_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        
        <div class="form-group mortgage-group-${idx}" style="display: none;">
          <label>2nd Mortgage Principal${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_mort_2_prin_${idx}" id="home_mort_2_prin_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group mortgage-group-${idx}" style="display: none;">
          <label>2nd Mortgage Interest${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_mort_2_int_${idx}" id="home_mort_2_int_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
      </div>
      
      <div class="form-grid form-grid-2" style="margin-top: 15px;">
        <div class="form-group">
          <label>Real property taxes${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_taxes_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group">
          <label>Homeowner's / renter's insurance${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_insurance_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
      </div>
      
      <div class="category-group-label" style="margin-top: 20px;">Maintenance & Utilities${labelSuffix}</div>
      <div class="form-grid form-grid-3">
        <div class="form-group">
          <label>Pest service${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_pest_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group">
          <label>Alarm system${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_alarm_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group">
          <label>Maintenance and repair${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_maint_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group">
          <label>Landscaping${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_landscaping_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group">
          <label>Pool${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_pool_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
        <div class="form-group">
          <label>Homeowners dues${labelSuffix}</label>
          <div class="input-wrapper">
            <span class="input-prefix">$</span>
            <input type="text" name="home_dues_${idx}" class="numeric-input" placeholder="0.00">
          </div>
        </div>
      </div>
    `;
    
    homesContainer.appendChild(card);
    
    // Toggle rent/mortgage fields based on radio selection
    const radios = card.querySelectorAll(`.home-type-radio`);
    const rentGroup = card.querySelector(`.rent-group-${idx}`);
    const mortGroups = card.querySelectorAll(`.mortgage-group-${idx}`);
    
    function toggleFields(type) {
      if (type === 'rent') {
        rentGroup.style.display = 'block';
        mortGroups.forEach(g => g.style.display = 'none');
      } else {
        rentGroup.style.display = 'none';
        mortGroups.forEach(g => g.style.display = 'block');
      }
      calculateTotals();
    }
    
    radios.forEach(r => {
      r.addEventListener('change', () => toggleFields(r.value));
    });
    
    // Setup initial fields visibility
    const checkedRadio = card.querySelector(`.home-type-radio:checked`);
    toggleFields(checkedRadio.value);
    
    // Bind numeric validation
    card.querySelectorAll('.numeric-input').forEach(input => {
      setupNumericValidation(input);
    });
    
    // Setup remove button listener
    if (!isFirst) {
      card.querySelector('.remove-home-btn').addEventListener('click', (e) => {
        const removeIdx = parseInt(e.target.dataset.index);
        removeHomeCard(removeIdx);
      });
    }
    
    calculateTotals();
  }

  function removeHomeCard(index) {
    const card = document.getElementById(`home-card-${index}`);
    if (card) {
      card.remove();
      // Re-index remaining homes after this index to keep things clean and correct
      const cards = homesContainer.querySelectorAll('.home-card');
      homeCount = 0;
      cards.forEach((c) => {
        homeCount++;
        const newIdx = homeCount;
        c.id = `home-card-${newIdx}`;
        c.dataset.index = newIdx;
        
        // Update Title
        const header = c.querySelector('.home-card-header');
        const titleSpan = header.querySelector('span');
        const isFirst = (newIdx === 1);
        titleSpan.textContent = `🏠 House ${newIdx}${isFirst ? ' (Primary)' : ''}`;
        
        // Update Remove button
        const removeBtn = header.querySelector('.remove-btn');
        if (isFirst && removeBtn) {
          removeBtn.remove();
        } else if (!isFirst && !removeBtn) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'remove-btn remove-home-btn';
          btn.dataset.index = newIdx;
          btn.textContent = '❌ Remove House';
          btn.addEventListener('click', (e) => removeHomeCard(newIdx));
          header.appendChild(btn);
        } else if (removeBtn) {
          removeBtn.dataset.index = newIdx;
        }
        
        // Update input names and classes recursively
        const inputs = c.querySelectorAll('input');
        const suffix = isFirst ? '' : ` - home ${newIdx}`;
        inputs.forEach(input => {
          if (input.type === 'radio') {
            input.name = `home_type_${newIdx}`;
          } else {
            // parse original name to get field base
            const match = input.name.match(/home_([a-z0-9_]+)_\d+/);
            if (match) {
              input.name = `home_${match[1]}_${newIdx}`;
            }
          }
          // Update label text if it follows
          const group = input.closest('.form-group');
          if (group) {
            const label = group.querySelector('label');
            if (label) {
              const cleanLabel = label.textContent.split(' - home')[0].split(' (Primary')[0];
              label.textContent = cleanLabel + suffix;
            }
          }
        });
        
        // Update categories labels
        const catLabels = c.querySelectorAll('.category-group-label');
        catLabels.forEach(lbl => {
          const cleanLabel = lbl.textContent.split(' - home')[0];
          lbl.textContent = cleanLabel + suffix;
        });
      });
      calculateTotals();
    }
  }

  addHomeBtn.addEventListener('click', addHomeCard);

  // --- Dynamic Other Expenses ---
  let otherCount = 0;

  function addOtherExpenseRow(description = '', est = '', act = '', prop = '') {
    if (otherCount >= LIMIT_OTHER_EXP) {
      showToast(`Limit reached: You can add up to ${LIMIT_OTHER_EXP} other monthly expenses.`);
      return;
    }
    otherCount++;
    const idx = otherCount;
    
    const row = document.createElement('div');
    row.className = 'dynamic-row dynamic-row-other';
    row.id = `other-row-${idx}`;
    row.dataset.index = idx;
    
    row.innerHTML = `
      <div class="form-group" style="margin-bottom: 0;">
        <label>Description</label>
        <input type="text" name="other_desc_${idx}" placeholder="e.g. Storage Unit" value="${description}">
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>Estimated</label>
        <div class="input-wrapper">
          <span class="input-prefix">$</span>
          <input type="text" name="other_amount_est_${idx}" data-mode="estimated" class="numeric-input other-amount-input" placeholder="0.00" value="${est}">
        </div>
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>Actual</label>
        <div class="input-wrapper">
          <span class="input-prefix">$</span>
          <input type="text" name="other_amount_act_${idx}" data-mode="actual" class="numeric-input other-amount-input" placeholder="0.00" value="${act}">
        </div>
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>Proposed</label>
        <div class="input-wrapper">
          <span class="input-prefix">$</span>
          <input type="text" name="other_amount_prop_${idx}" data-mode="proposed" class="numeric-input other-amount-input" placeholder="0.00" value="${prop}">
        </div>
      </div>
      <button type="button" class="remove-btn remove-other-btn" data-index="${idx}" style="height: 45px; margin-bottom: 0;">❌ Remove</button>
    `;
    
    otherExpensesContainer.appendChild(row);
    
    // Bind numeric validations
    row.querySelectorAll('.numeric-input').forEach(input => {
      setupNumericValidation(input);
    });
    
    // Setup remove listener
    row.querySelector('.remove-other-btn').addEventListener('click', (e) => {
      const remIdx = parseInt(e.target.dataset.index);
      removeOtherRow(remIdx);
    });
    
    updateModeVisibility();
    calculateTotals();
  }

  function removeOtherRow(index) {
    const row = document.getElementById(`other-row-${index}`);
    if (row) {
      row.remove();
      // Re-index remaining
      const rows = otherExpensesContainer.querySelectorAll('.dynamic-row-other');
      otherCount = 0;
      rows.forEach(r => {
        otherCount++;
        const newIdx = otherCount;
        r.id = `other-row-${newIdx}`;
        r.querySelector('.remove-other-btn').dataset.index = newIdx;
        
        r.querySelector(`input[name^="other_desc_"]`).name = `other_desc_${newIdx}`;
        r.querySelector(`input[name^="other_amount_est_"]`).name = `other_amount_est_${newIdx}`;
        r.querySelector(`input[name^="other_amount_act_"]`).name = `other_amount_act_${newIdx}`;
        r.querySelector(`input[name^="other_amount_prop_"]`).name = `other_amount_prop_${newIdx}`;
      });
      calculateTotals();
    }
  }

  addOtherBtn.addEventListener('click', () => addOtherExpenseRow());

  // --- Dynamic Installment Debts Management ---
  let debtCount = 0;

  function addDebtRow(paidTo = '', forText = '', monthly = '', balance = '', dateVal = '', isExample = false) {
    if (debtCount >= LIMIT_DEBTS) {
      showToast(`Limit reached: You can add up to ${LIMIT_DEBTS} installment debts.`);
      return;
    }
    debtCount++;
    const idx = debtCount;
    
    const row = document.createElement('div');
    row.className = `dynamic-row dynamic-row-debt ${isExample ? 'example-debt' : ''}`;
    row.id = `debt-row-${idx}`;
    row.dataset.index = idx;
    
    row.innerHTML = `
      <div class="form-group" style="margin-bottom: 0;">
        <label>Paid to</label>
        <input type="text" name="debt_paid_to_${idx}" class="debt-input" placeholder="e.g. Honda Finance" value="${paidTo}">
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>For</label>
        <input type="text" name="debt_for_${idx}" class="debt-input" placeholder="e.g. Car loan" value="${forText}">
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>Monthly amount</label>
        <div class="input-wrapper">
          <span class="input-prefix">$</span>
          <input type="text" name="debt_monthly_${idx}" class="numeric-input debt-monthly-input" placeholder="0.00" value="${monthly}">
        </div>
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>Balance</label>
        <div class="input-wrapper">
          <span class="input-prefix">$</span>
          <input type="text" name="debt_balance_${idx}" class="numeric-input debt-balance-input" placeholder="0.00" value="${balance}">
        </div>
      </div>
      <div class="form-group" style="margin-bottom: 0;">
        <label>Date of last payment</label>
        <input type="text" name="debt_date_${idx}" class="debt-input" placeholder="MM/DD/YYYY" value="${dateVal}">
      </div>
      <button type="button" class="remove-btn remove-debt-btn" data-index="${idx}" style="height: 45px; margin-bottom: 0;">❌ Remove</button>
    `;
    
    debtsContainer.appendChild(row);
    
    // Bind numeric validation
    row.querySelectorAll('.numeric-input').forEach(input => {
      setupNumericValidation(input);
    });
    
    // If the user types in any input inside an example row, remove the example-debt style class
    row.querySelectorAll('input').forEach(input => {
      input.addEventListener('focus', () => {
        row.classList.remove('example-debt');
      });
    });
    
    // Setup remove listener
    row.querySelector('.remove-debt-btn').addEventListener('click', (e) => {
      const remIdx = parseInt(e.target.dataset.index);
      removeDebtRow(remIdx);
    });
    
    calculateTotals();
  }

  function removeDebtRow(index) {
    const row = document.getElementById(`debt-row-${index}`);
    if (row) {
      row.remove();
      // Re-index remaining
      const rows = debtsContainer.querySelectorAll('.dynamic-row-debt');
      debtCount = 0;
      rows.forEach(r => {
        debtCount++;
        const newIdx = debtCount;
        r.id = `debt-row-${newIdx}`;
        r.querySelector('.remove-debt-btn').dataset.index = newIdx;
        
        r.querySelector(`input[name^="debt_paid_to_"]`).name = `debt_paid_to_${newIdx}`;
        r.querySelector(`input[name^="debt_for_"]`).name = `debt_for_${newIdx}`;
        r.querySelector(`input[name^="debt_monthly_"]`).name = `debt_monthly_${newIdx}`;
        r.querySelector(`input[name^="debt_balance_"]`).name = `debt_balance_${newIdx}`;
        r.querySelector(`input[name^="debt_date_"]`).name = `debt_date_${newIdx}`;
      });
      calculateTotals();
    }
  }

  addDebtBtn.addEventListener('click', () => addDebtRow());

  // --- Real-time Grouping and Arithmetic Calculations ---
  function calculateTotals() {
    let homeRentMortTotal = 0;
    let homeTaxesTotal = 0;
    let homeInsuranceTotal = 0;
    let homeMaintenanceTotal = 0;
    
    // Sum up Home section
    const homeCards = homesContainer.querySelectorAll('.home-card');
    homeCards.forEach(c => {
      const idx = c.dataset.index;
      const type = c.querySelector(`.home-type-radio:checked`).value;
      
      if (type === 'rent') {
        const rentAmount = parseFloat(document.getElementById(`home_rent_amount_${idx}`).value) || 0;
        homeRentMortTotal += rentAmount;
      } else {
        const p1 = parseFloat(document.getElementById(`home_mort_1_prin_${idx}`).value) || 0;
        const i1 = parseFloat(document.getElementById(`home_mort_1_int_${idx}`).value) || 0;
        const p2 = parseFloat(document.getElementById(`home_mort_2_prin_${idx}`).value) || 0;
        const i2 = parseFloat(document.getElementById(`home_mort_2_int_${idx}`).value) || 0;
        homeRentMortTotal += (p1 + i1 + p2 + i2);
      }
      
      const taxes = parseFloat(c.querySelector(`input[name="home_taxes_${idx}"]`).value) || 0;
      const insurance = parseFloat(c.querySelector(`input[name="home_insurance_${idx}"]`).value) || 0;
      
      homeTaxesTotal += taxes;
      homeInsuranceTotal += insurance;
      
      const pest = parseFloat(c.querySelector(`input[name="home_pest_${idx}"]`).value) || 0;
      const alarm = parseFloat(c.querySelector(`input[name="home_alarm_${idx}"]`).value) || 0;
      const maint = parseFloat(c.querySelector(`input[name="home_maint_${idx}"]`).value) || 0;
      const landscaping = parseFloat(c.querySelector(`input[name="home_landscaping_${idx}"]`).value) || 0;
      const pool = parseFloat(c.querySelector(`input[name="home_pool_${idx}"]`).value) || 0;
      const dues = parseFloat(c.querySelector(`input[name="home_dues_${idx}"]`).value) || 0;
      
      homeMaintenanceTotal += (pest + alarm + maint + landscaping + pool + dues);
    });

    // Write home subtotals to sidebar
    document.getElementById('sum-home-rent-mort').textContent = homeRentMortTotal.toFixed(2);
    document.getElementById('sum-home-maintenance').textContent = homeMaintenanceTotal.toFixed(2);
    
    // Sum standard categories from the schema based on current mode
    const categoryTotals = {};
    const schemaInputs = form.querySelectorAll('input[name^="category__"]');
    
    schemaInputs.forEach(input => {
      // Name is: category__{field_key}__{mode}
      const match = input.name.match(/^category__([a-zA-Z0-9_]+)__(estimated|actual|proposed)$/);
      if (match) {
        const fieldKey = match[1];
        const mode = match[2];
        
        if (mode === currentMode) {
          const val = parseFloat(input.value) || 0;
          
          // Let's find which section this field belongs to
          const sectionKey = input.dataset.section;
          if (sectionKey) {
            categoryTotals[sectionKey] = (categoryTotals[sectionKey] || 0) + val;
          }
        }
      }
    });

    // Write category subtotals to sidebar
    document.getElementById('sum-healthcare').textContent = (categoryTotals['healthcare'] || 0).toFixed(2);
    document.getElementById('sum-groceries').textContent = (categoryTotals['groceries'] || 0).toFixed(2);
    document.getElementById('sum-utilities').textContent = (categoryTotals['utilities'] || 0).toFixed(2);
    document.getElementById('sum-telephone').textContent = (categoryTotals['telephone'] || 0).toFixed(2);
    document.getElementById('sum-education').textContent = (categoryTotals['education'] || 0).toFixed(2);
    document.getElementById('sum-entertainment').textContent = (categoryTotals['entertainment'] || 0).toFixed(2);
    document.getElementById('sum-auto').textContent = (categoryTotals['auto'] || 0).toFixed(2);
    
    const childCare = categoryTotals['childcare'] || 0;
    const laundry = categoryTotals['laundry'] || 0;
    const clothes = categoryTotals['clothes'] || 0;
    const insurance = categoryTotals['insurance'] || 0;
    const savings = categoryTotals['savings'] || 0;
    const charitable = categoryTotals['charitable'] || 0;
    const eatingOut = categoryTotals['eatingout'] || 0;

    // Sum Installment Debts
    let debtMonthlyTotal = 0;
    const debtRows = debtsContainer.querySelectorAll('.dynamic-row-debt');
    debtRows.forEach(row => {
      const idx = row.dataset.index;
      // Note: check that it is NOT styled as example, or if it is, we still sum it if we consider examples as part of calculation.
      // Instructions: "keep to lines with examples in light-gray. Make those lines removable."
      // Examples have default values of 0 if empty, but we allow user to type.
      const val = parseFloat(row.querySelector(`input[name="debt_monthly_${idx}"]`).value) || 0;
      debtMonthlyTotal += val;
    });
    document.getElementById('sum-debts').textContent = debtMonthlyTotal.toFixed(2);

    // Sum Other expenses
    let otherCustomTotal = 0;
    const otherRows = otherExpensesContainer.querySelectorAll('.dynamic-row-other');
    otherRows.forEach(row => {
      const idx = row.dataset.index;
      const val = parseFloat(row.querySelector(`input[name="other_amount_${currentMode}_${idx}"]`).value) || 0;
      otherCustomTotal += val;
    });
    
    // Total other expenses is standard other + custom other
    const standardOtherTotal = categoryTotals['other'] || 0;
    const finalOtherTotal = standardOtherTotal + otherCustomTotal;
    document.getElementById('sum-other').textContent = finalOtherTotal.toFixed(2);

    // Calculate Grand Total
    const grandTotal = (
      homeRentMortTotal + 
      homeTaxesTotal + 
      homeInsuranceTotal + 
      homeMaintenanceTotal + 
      (categoryTotals['healthcare'] || 0) + 
      childCare + 
      (categoryTotals['groceries'] || 0) + 
      eatingOut + 
      (categoryTotals['utilities'] || 0) + 
      (categoryTotals['telephone'] || 0) + 
      laundry + 
      clothes + 
      (categoryTotals['education'] || 0) + 
      (categoryTotals['entertainment'] || 0) + 
      (categoryTotals['auto'] || 0) + 
      insurance + 
      savings + 
      charitable + 
      debtMonthlyTotal + 
      finalOtherTotal
    );

    document.getElementById('sum-grand-total').textContent = grandTotal.toFixed(2);
  }

  // Hide inputs of modes that are not active, so user only focuses on currentMode inputs
  // But wait! It is better to show only the inputs for the active mode, or show all but highlight active?
  // Let's hide/show the columns of inputs dynamically in the standard category sections!
  // This will make the UI extremely neat: only the selected mode's inputs are shown!
  function updateModeVisibility() {
    // Show only the input fields for the active mode
    const modes = ['estimated', 'actual', 'proposed'];
    modes.forEach(mode => {
      const inputs = form.querySelectorAll(`input[data-mode="${mode}"]`);
      const headers = form.querySelectorAll(`.mode-header-${mode}`);
      const otherInputs = otherExpensesContainer.querySelectorAll(`input[data-mode="${mode}"]`);
      
      if (mode === currentMode) {
        inputs.forEach(i => {
          i.closest('.input-wrapper').style.display = 'flex';
          const gp = i.closest('.mode-input-col');
          if (gp) gp.style.display = 'block';
        });
        headers.forEach(h => h.style.display = 'table-cell');
        otherInputs.forEach(i => {
          i.closest('.form-group').style.display = 'flex';
        });
      } else {
        inputs.forEach(i => {
          i.closest('.input-wrapper').style.display = 'none';
          const gp = i.closest('.mode-input-col');
          if (gp) gp.style.display = 'none';
        });
        headers.forEach(h => h.style.display = 'none');
        otherInputs.forEach(i => {
          i.closest('.form-group').style.display = 'none';
        });
      }
    });
    
    // Update badge in sidebar
    document.getElementById('selected-mode-badge').textContent = currentMode;
  }

  // --- Initial Setup ---
  // 1. Add primary home card
  addHomeCard();
  
  // 2. Add 3 example installment debt rows in light-gray (Honda Finance, 401K, WellsFargo)
  // Example Honda: monthly 350.00, balance 12500.00, date 06/15/2026
  // Example 401K: monthly 150.00, balance 4500.00, date 07/01/2026
  // Example WellsFargo: monthly 200.00, balance 3200.00, date 06/28/2026
  addDebtRow('Honda Finance (Example)', 'Car loan', '350.00', '12500.00', '06/15/2026', true);
  addDebtRow('401K loan (Example)', 'Retirement loan', '150.00', '4500.00', '07/01/2026', true);
  addDebtRow('WellsFargo (Example)', 'Personal loan', '200.00', '3200.00', '06/28/2026', true);

  // 3. Initialize numeric inputs that are pre-baked in HTML
  form.querySelectorAll('.numeric-input').forEach(input => {
    setupNumericValidation(input);
  });

  // 4. Setup mode visibility
  updateModeVisibility();

  // 5. Run initial math
  calculateTotals();
});
