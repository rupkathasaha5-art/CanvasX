import { Router, raw } from 'express';
import sharp from 'sharp';
import { uploadFailure } from './cloudinary.js';
import { assetIds, imageTypes, imageLimit, vercelImageLimit } from '../shared/blocks.js';
import { exportEvent, newProject, objectId, updateProject } from './validation.js';

function missing(res) {
  return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found.' } });
}

function conflict(res) {
  return res.status(409).json({ error: { code: 'STALE_REVISION', message: 'Reload the latest project and try again.' } });
}

function storageFailure(res, message) {
  return res.status(503).json({ error: { code: 'IMAGE_STORAGE', message } });
}

export function projects({ Project, Export, Asset }, vercel = false, images = null) {
  const limit = vercel ? vercelImageLimit : imageLimit;
  const router = Router();
  router.param('id', (req, res, next, id) => {
    req.projectFilter = { _id: objectId.parse(id), owner: req.user._id };
    if (req.method !== 'DELETE') req.projectFilter.deleting = { $ne: true };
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
    // Keep a retryable project entry until all remote assets are gone.
    const project = await Project.findOneAndUpdate(req.projectFilter, { $set: { deleting: true } });
    if (!project) return missing(res);
    const filter = { owner: req.user._id, project: project._id };
    const remote = await Asset.find({ ...filter, cloudinaryId: { $exists: true } }).lean();
    if (remote.length && !images) return storageFailure(res, 'Restore Cloudinary access and retry deletion.');
    for (let i = 0; i < remote.length; i += 4) {
      const results = await Promise.allSettled(remote.slice(i, i + 4).map(async asset => {
        await images.remove(asset.cloudinaryId);
        await Asset.deleteOne({ ...filter, _id: asset._id });
      }));
      if (results.some(result => result.status === 'rejected')) {
        return storageFailure(res, 'Image cleanup is incomplete. Retry project deletion.');
      }
    }
    await Export.deleteMany(filter);
    await Asset.deleteMany({ ...filter, cloudinaryId: { $exists: false } });
    await Project.deleteOne(req.projectFilter);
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
    const asset = new Asset({ owner: req.user._id, project: req.params.id });
    if (images) {
      asset.cloudinaryId = 'canvasx/' + asset.id;
      try {
        await images.upload(asset.cloudinaryId, bytes);
      } catch (error) {
        const message = uploadFailure(error);
        console.error('[image upload]', message);
        return storageFailure(res, message);
      }
    } else asset.bytes = bytes;
    try {
      await asset.save();
      // Deletion may have started while Sharp or Cloudinary was working.
      if (!await Project.exists(req.projectFilter)) {
        if (images) await images.remove(asset.cloudinaryId);
        await asset.deleteOne();
        return missing(res);
      }
    } catch {
      if (images && asset.isNew) await images.remove(asset.cloudinaryId).catch(() => {});
      return storageFailure(res, 'Image could not be saved. Please try again.');
    }
    res.status(201).json({ id: asset.id });
  });
  router.get('/images/:assetId', async (req, res) => {
    const asset = await Asset.findOne({ _id: objectId.parse(req.params.assetId), owner: req.user._id }).select('+bytes');
    if (!asset) return res.sendStatus(404);
    if (asset.cloudinaryId && !images) return storageFailure(res, 'Cloudinary is unavailable.');
    try {
      const bytes = asset.cloudinaryId ? await images.read(asset.cloudinaryId) : Buffer.from(asset.bytes);
      res.set('X-Content-Type-Options', 'nosniff').type('image/webp').send(bytes);
    } catch {
      return storageFailure(res, 'Image temporarily unavailable. Please try again.');
    }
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
