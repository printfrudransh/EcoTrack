/**
 * EcoTrack - Safe Points Formula Evaluator
 * Safely parses and evaluates sustainability points formulas without eval()
 * Supports:
 *   Method A: Fixed Points
 *   Method B: Points Per Unit
 *   Method C: Tier-Based Rewards
 *   Method D: Base Points + Quantity Bonus
 *   Method E: Custom Formula Builder (MIN, MAX, +, -, *, /, parenthesis, variables)
 */

/**
 * Parse and evaluate safe arithmetic expressions with MIN/MAX and variables.
 * Supported tokens: numbers, identifiers (verified_quantity, base_points, points_per_unit, max_points),
 * operators (+, -, *, /), functions (MIN, MAX), parentheses ( ).
 */
export function evaluateSafeExpression(expression, variables = {}) {
  if (!expression || typeof expression !== 'string') {
    throw new Error('Expression must be a non-empty string.');
  }

  // Tokenize
  const raw = expression.trim();
  const tokenRegex = /\s*([0-9]+(?:\.[0-9]+)?|[A-Za-z_][A-Za-z0-9_]*|\+|-|\*|\/|\(|\)|,)\s*/g;
  const tokens = [];
  let match;
  let lastIndex = 0;

  while ((match = tokenRegex.exec(raw)) !== null) {
    if (match.index !== lastIndex) {
      throw new Error(`Unexpected character in formula near "${raw.slice(lastIndex, match.index)}"`);
    }
    tokens.push(match[1]);
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex !== raw.length) {
    throw new Error(`Invalid token near "${raw.slice(lastIndex)}"`);
  }

  if (tokens.length === 0) {
    throw new Error('Formula cannot be blank.');
  }

  let pos = 0;

  function peek() {
    return tokens[pos];
  }

  function consume(expected) {
    const token = tokens[pos];
    if (expected && token !== expected) {
      throw new Error(`Expected "${expected}" but found "${token || 'END'}"`);
    }
    pos++;
    return token;
  }

  // Recursive descent parser
  function parseExpression() {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (op === '+') left += right;
      else left -= right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseFactor();
      if (op === '*') {
        left *= right;
      } else {
        if (Math.abs(right) < 1e-9) {
          throw new Error('Division by zero detected in points calculation formula.');
        }
        left /= right;
      }
    }
    return left;
  }

  function parseFactor() {
    const token = peek();

    if (token === '+') {
      consume('+');
      return parseFactor();
    }
    if (token === '-') {
      consume('-');
      return -parseFactor();
    }

    if (token === '(') {
      consume('(');
      const val = parseExpression();
      consume(')');
      return val;
    }

    // Number literal
    if (/^[0-9]+(?:\.[0-9]+)?$/.test(token)) {
      consume();
      return parseFloat(token);
    }

    // Identifier: function or variable
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(token)) {
      const ident = consume();
      const upper = ident.toUpperCase();

      if (upper === 'MIN' || upper === 'MAX') {
        consume('(');
        const arg1 = parseExpression();
        consume(',');
        const arg2 = parseExpression();
        consume(')');
        return upper === 'MIN' ? Math.min(arg1, arg2) : Math.max(arg1, arg2);
      }

      // Check variable
      const varKey = ident.toLowerCase();
      if (Object.prototype.hasOwnProperty.call(variables, varKey)) {
        return parseFloat(variables[varKey]) || 0;
      }

      // Also check standard variable aliases
      const normalizedAliases = {
        quantity: variables.verified_quantity,
        qty: variables.verified_quantity,
        verified_quantity: variables.verified_quantity,
        base_points: variables.base_points,
        points_per_unit: variables.points_per_unit,
        max_points: variables.max_points,
      };

      if (normalizedAliases[varKey] !== undefined) {
        return parseFloat(normalizedAliases[varKey]) || 0;
      }

      throw new Error(`Unknown variable or function "${ident}". Allowed: verified_quantity, base_points, points_per_unit, max_points, MIN, MAX`);
    }

    throw new Error(`Unexpected token "${token || 'END'}" in formula.`);
  }

  const result = parseExpression();
  if (pos < tokens.length) {
    throw new Error(`Unexpected extra tokens in formula: "${tokens.slice(pos).join(' ')}"`);
  }

  if (isNaN(result) || !isFinite(result)) {
    throw new Error('Formula evaluated to an invalid numeric result.');
  }

  return result;
}

/**
 * Validates a formula string safely without side-effects
 */
export function validateCustomFormula(formulaStr) {
  if (!formulaStr || !formulaStr.trim()) {
    return { valid: false, error: 'Custom formula string cannot be empty.' };
  }
  try {
    const testVars = {
      verified_quantity: 5,
      base_points: 10,
      points_per_unit: 2,
      max_points: 50,
    };
    const val = evaluateSafeExpression(formulaStr, testVars);
    if (val < 0) {
      return { valid: false, error: 'Formula resulted in a negative point value for test quantity (5 units).' };
    }
    return { valid: true, sampleResult: val };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

/**
 * Main evaluation function for an activity rule
 * @param {Object} rule - The activity rule configuration
 * @param {number|string} verifiedQuantity - The quantity submitted/verified
 */
export function calculateActivityReward(rule, verifiedQuantity = 1) {
  if (!rule) {
    return {
      points: 20,
      raw_points: 20,
      reward_method: 'fixed',
      calculation_details: 'Default fixed points award (20 pts)',
      is_capped: false,
      is_below_min: false,
    };
  }

  const method = rule.reward_method || 'fixed';
  const qty = Math.max(0, parseFloat(verifiedQuantity) || 1);
  const minQty = rule.minimum_quantity ? parseFloat(rule.minimum_quantity) : 0;
  const maxPoints = rule.maximum_points ? parseInt(rule.maximum_points, 10) : 100;

  // Check minimum eligible quantity (for quantity-based methods)
  if (['quantity_based', 'points_per_unit', 'tier_based', 'base_plus_quantity'].includes(method) && minQty > 0 && qty < minQty) {
    return {
      points: 0,
      raw_points: 0,
      reward_method: method,
      calculation_details: `Verified quantity (${qty} ${rule.unit || 'units'}) is below minimum eligible threshold (${minQty} ${rule.unit || 'units'}). 0 points awarded.`,
      is_capped: false,
      is_below_min: true,
      applied_rule: rule,
    };
  }

  let rawPoints = 0;
  let formulaDesc = '';

  switch (method) {
    case 'fixed': {
      rawPoints = rule.fixed_points !== undefined ? parseInt(rule.fixed_points, 10) : 20;
      formulaDesc = `Fixed reward: ${rawPoints} points per approved activity`;
      break;
    }

    case 'quantity_based':
    case 'points_per_unit': {
      const rate = parseFloat(rule.points_per_unit || 0);
      rawPoints = Math.round(qty * rate);
      formulaDesc = `${qty} ${rule.unit || 'unit'} × ${rate} pts/${rule.unit || 'unit'} = ${rawPoints} pts`;
      break;
    }

    case 'tier_based': {
      let tiers = [];
      try {
        if (typeof rule.tier_ranges_json === 'string') {
          tiers = JSON.parse(rule.tier_ranges_json);
        } else if (Array.isArray(rule.tier_ranges_json)) {
          tiers = rule.tier_ranges_json;
        } else if (rule.tiers && Array.isArray(rule.tiers)) {
          tiers = rule.tiers;
        }
      } catch (e) {
        tiers = [];
      }

      if (!tiers || tiers.length === 0) {
        // Fallback default tiers if not yet configured
        tiers = [
          { min: 0, max: 2, points: 10 },
          { min: 2, max: 5, points: 20 },
          { min: 5, max: 10, points: 35 },
          { min: 10, max: 9999, points: 50 },
        ];
      }

      // Match tier: qty >= min and (max == null or qty < max or max-tier)
      let matchedTier = tiers[0];
      for (const t of tiers) {
        const tMin = parseFloat(t.min !== undefined ? t.min : t.min_quantity || 0);
        const tMax = t.max !== undefined && t.max !== null ? parseFloat(t.max) : (t.max_quantity ? parseFloat(t.max_quantity) : Infinity);
        if (qty >= tMin && (qty <= tMax || tMax === Infinity)) {
          matchedTier = t;
        }
      }

      const tierPoints = parseInt(matchedTier.points !== undefined ? matchedTier.points : matchedTier.reward_points || 20, 10);
      rawPoints = tierPoints;
      const tMinLabel = matchedTier.min !== undefined ? matchedTier.min : matchedTier.min_quantity;
      const tMaxLabel = matchedTier.max !== undefined ? matchedTier.max : (matchedTier.max_quantity || '+');
      formulaDesc = `Tier Range [${tMinLabel} - ${tMaxLabel} ${rule.unit || 'units'}]: Matched ${qty} ${rule.unit || 'units'} = ${tierPoints} pts`;
      break;
    }

    case 'base_plus_quantity': {
      const base = parseInt(rule.base_points || 0, 10);
      const rate = parseFloat(rule.points_per_unit || 0);
      const qtyBonus = Math.round(qty * rate);
      rawPoints = base + qtyBonus;
      formulaDesc = `Base ${base} pts + (${qty} ${rule.unit || 'unit'} × ${rate} pts) = ${rawPoints} pts`;
      break;
    }

    case 'custom_formula': {
      const formulaStr = rule.formula_expression || `MIN(${rule.base_points || 10} + (verified_quantity * ${rule.points_per_unit || 3}), ${maxPoints})`;
      try {
        const evaluated = evaluateSafeExpression(formulaStr, {
          verified_quantity: qty,
          quantity: qty,
          base_points: rule.base_points || 0,
          points_per_unit: parseFloat(rule.points_per_unit || 0),
          max_points: maxPoints,
        });
        rawPoints = Math.round(Math.max(0, evaluated));
        formulaDesc = `Formula: ${formulaStr} [qty=${qty}] = ${rawPoints} pts`;
      } catch (err) {
        rawPoints = rule.fixed_points || 20;
        formulaDesc = `Formula error (${err.message}) -> Fallback fixed: ${rawPoints} pts`;
      }
      break;
    }

    default:
      rawPoints = rule.fixed_points || 20;
      formulaDesc = `Fixed reward: ${rawPoints} points`;
  }

  // Apply maximum points cap
  let finalPoints = rawPoints;
  let isCapped = false;
  if (maxPoints && maxPoints > 0 && rawPoints > maxPoints) {
    finalPoints = maxPoints;
    isCapped = true;
    formulaDesc += ` (capped at max ${maxPoints} pts)`;
  }

  return {
    points: finalPoints,
    raw_points: rawPoints,
    reward_method: method,
    calculation_details: formulaDesc,
    is_capped: isCapped,
    is_below_min: false,
    applied_rule: rule,
  };
}
