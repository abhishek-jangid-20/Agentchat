const express = require('express');
const router = express.Router();
const {
    createAgent, getUserAgents, getPublicAgents,
    getAgentById, updateAgent, deleteAgent,
    clearMemory, appendMemory,
} = require('../controllers/AgentController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/create', createAgent);
router.get('/user', getUserAgents);
router.get('/public', getPublicAgents);
router.get('/:id', getAgentById);
router.put('/update/:id', updateAgent);
router.delete('/:id', deleteAgent);
router.delete('/:id/memory', clearMemory);
router.post('/:id/memory', appendMemory);

module.exports = router;
