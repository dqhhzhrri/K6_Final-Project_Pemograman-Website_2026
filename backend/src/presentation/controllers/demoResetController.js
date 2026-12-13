import { resetDemoData } from '../../application/master/demoResetService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const resetDemo = asyncHandler(async (req, res) => {
  const data = await resetDemoData();
  return sendSuccess(res, {
    message: 'Data demo berhasil dikembalikan ke kondisi awal.',
    data,
  });
});
