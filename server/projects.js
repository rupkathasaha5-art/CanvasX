import { Router } from 'express';
import { exportEvent, newProject, objectId, updateProject } from './validation.js';

function missing(res) {
  return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found.' } });
}

function conflict(res) {
  return res.status(409).json({ error: { code: 'STALE_REVISION', message: 'Reload the latest project and try again.' } });
}

export function projects({ Project, Export }) {
  const router = Router();
  router.param('id', (req, res, next, id) => {
    req.projectFilter = { _id: objectId.parse(id), owner: req.user._id };
    next();
  });

  router.get('/projects', async (req, res) => {
    res.json(await Project.aggregate([
      { $match: { owner: req.user._id } },
      { $sort: { updatedAt: -1, _id: -1 } },
      { $project: {
        name: 1, revision: 1, createdAt: 1, updatedAt: 1,
        preview: { $slice: ['$document.blocks.type', 4] },
      } },
    ]));
  });
  router.post('/projects', async (req, res) => {
    const values = newProject.parse(req.body);
    const project = await Project.create({ ...values, owner: req.user._id });
    res.status(201).json(project);
  });
  router.get('/projects/:id', async (req, res) => {
    const project = await Project.findOne(req.projectFilter);
    if (!project) return missing(res);
    res.json(project);
  });
  router.patch('/projects/:id', async (req, res) => {
    const { revision, ...changes } = updateProject.parse(req.body);
    const project = await Project.findOneAndUpdate(
      { ...req.projectFilter, revision },
      { $set: changes, $inc: { revision: 1 } },
      { returnDocument: 'after', runValidators: true },
    );
    if (project) return res.json(project);
    if (await Project.exists(req.projectFilter)) return conflict(res);
    return missing(res);
  });
  router.delete('/projects/:id', async (req, res) => {
    const deleted = await Project.findOneAndDelete(req.projectFilter);
    if (!deleted) return missing(res);
    await Export.deleteMany({ owner: req.user._id, project: deleted._id });
    res.sendStatus(204);
  });

  router.get('/exports', async (req, res) => {
    res.json(await Export.find({ owner: req.user._id }).sort({ createdAt: -1 }));
  });
  router.get('/projects/:id/exports', async (req, res) => {
    if (!await Project.exists(req.projectFilter)) return missing(res);
    res.json(await Export.find({ owner: req.user._id, project: req.params.id }).sort({ createdAt: -1 }));
  });
  router.post('/projects/:id/exports', async (req, res) => {
    const event = exportEvent.parse(req.body);
    const project = await Project.findOne(req.projectFilter).select('revision');
    if (!project) return missing(res);
    if (event.revision !== project.revision) return conflict(res);
    const record = await Export.create({ ...event, owner: req.user._id, project: project._id });
    res.status(201).json(record);
  });
  return router;
}
