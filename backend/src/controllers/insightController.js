import { asyncHandler } from '../utils/asyncHandler.js';
import { generateSpendingInsights } from '../services/insightService.js';

export const getInsights = asyncHandler(async (req, res) => {
  const data = await generateSpendingInsights(req.user.id);
  res.json({ success: true, data });
});
