import { Router } from 'express';
import PollController from '../controllers/PollController';

const router = Router();

router.get('/active', PollController.getActivePoll);
router.get('/history', PollController.getPollHistory);
router.get('/can-create', PollController.canCreate);
router.get('/:id', PollController.getPollById);
router.post('/:id/vote', PollController.submitVote);

export default router;