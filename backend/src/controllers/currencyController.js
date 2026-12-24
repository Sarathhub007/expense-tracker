import { asyncHandler } from '../utils/asyncHandler.js';
import { getExchangeRates } from '../services/currencyService.js';

export const getRates = asyncHandler(async (req, res) => {
  const base = (req.query.base || 'USD').toUpperCase();
  const data = await getExchangeRates(base);
  res.json({ success: true, data });
});
