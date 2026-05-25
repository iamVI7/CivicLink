const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/auth');
const commentController = require('../controllers/commentController');

router.use(protect);

router.get('/', commentController.getIssueComments);
router.post('/', commentController.addComment);
router.post('/:commentId/like', commentController.toggleLike);
router.post('/:commentId/pin', commentController.togglePin);
router.delete('/:commentId', commentController.deleteComment);

module.exports = router;