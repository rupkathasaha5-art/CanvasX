import { Router, raw } from 'express';
import sharp from 'sharp';
import { assetIds, imageTypes, imageLimit, vercelImageLimit } from '../shared/blocks.js';
import { exportEvent, newProject, objectId, updateProject } from './validation.js';

function missing(res) {
  return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found.' } });
}

function conflict(res) {
  return res.status(409).json({ error: { code: 'STALE_REVISION', message: 'Reload the latest project and try again.' } });
}

export function projects({ Project, Export, Asset }, vercel = false) {
  const limit = vercel ? vercelImageLimit : imageLimit;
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
    if (assetIds(values.document.blocks).length) return missingImage(res);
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
    const ids = assetIds(changes.document?.blocks || []);
    if (ids.length && await Asset.countDocuments({
      _id: { $in: ids }, owner: req.user._id, project: req.params.id,
    }) !== ids.length) return missingImage(res);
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
    await Asset.deleteMany({ owner: req.user._id, project: deleted._id });
    res.sendStatus(204);
  });

  function missingImage(res) {
    return res.status(400).json({ error: { code: 'INVALID_IMAGE', message: 'This image is unavailable for this project.' } });
  }

  router.post('/projects/:id/images', raw({ type: imageTypes, limit, inflate: false }), async (req, res) => {
    if (!await Project.exists(req.projectFilter)) return missing(res);
    let bytes;
    try {
      if (!Buffer.isBuffer(req.body) || !req.body.length) return missingImage(res);
      const image = sharp(req.body, { limitInputPixels: 25000000 });
      const { format, pages } = await image.metadata();
      if (pages > 1 || !imageTypes.includes('image/' + format) || !req.is('image/' + format)) return missingImage(res);
      bytes = await image.rotate().resize(2048, 2048, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 88 }).toBuffer();
    } catch {
      return res.status(400).json({ error: { code: 'INVALID_IMAGE', message: 'Choose a valid JPEG, PNG or WebP up to 25 megapixels.' } });
    }
    if (vercel && bytes.length > limit) {
      return res.status(413).json({ error: { code: 'TOO_LARGE', message: 'Optimized image exceeds 4 MB. Choose a smaller image.' } });
    }
    const asset = await Asset.create({ owner: req.user._id, project: req.params.id, bytes });
    res.status(201).json({ id: asset.id });
  });
  router.get('/images/:assetId', async (req, res) => {
    const asset = await Asset.findOne({ _id: objectId.parse(req.params.assetId), owner: req.user._id }).select('+bytes');
    if (!asset) return res.sendStatus(404);
    res.set('X-Content-Type-Options', 'nosniff').type('image/webp').send(Buffer.from(asset.bytes));
  });

  router.get('/exports', async (req, res) => {
    res.json(await Export.find({ owner: req.user._id }).sort({ createdAt: -1 }));
  });
  router.get('/exports/:exportId/snapshot', async (req, res) => {
    const record = await Export.findOne({
      _id: objectId.parse(req.params.exportId), owner: req.user._id, downloadable: true,
    }).select('+snapshot');
    if (!record?.snapshot || !await Project.exists({ _id: record.project, owner: req.user._id })) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Export unavailable.' } });
    }
    res.json(record.snapshot);
  });
  router.get('/projects/:id/exports', async (req, res) => {
    if (!await Project.exists(req.projectFilter)) return missing(res);
    res.json(await Export.find({ owner: req.user._id, project: req.params.id }).sort({ createdAt: -1 }));
  });
  router.post('/projects/:id/exports', async (req, res) => {
    const event = exportEvent.parse(req.body);
    const project = await Project.findOne(req.projectFilter).select('revision name document');
    if (!project) return missing(res);
    if (event.revision !== project.revision) return conflict(res);
    const snapshot = event.format === 'html' ? { name: project.name, document: project.document } : undefined;
    const record = await Export.create({
      ...event, owner: req.user._id, project: project._id, snapshot, downloadable: !!snapshot,
    });
    res.status(201).json(record.toObject({ useProjection: true }));
  });
  return router;
}
