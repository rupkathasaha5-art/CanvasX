import { Schema } from 'mongoose';

export function models(db) {
  const options = { timestamps: true, versionKey: false };
  const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true };
  const user = new Schema({
    email: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    bio: { type: String, default: '' },
    passwordHash: { type: String, required: true, select: false },
  }, options);

  const project = new Schema({
    owner,
    name: { type: String, required: true },
    revision: { type: Number, default: 0 },
    deleting: { type: Boolean, select: false },
    document: { type: Schema.Types.Mixed, required: true },
  }, { ...options, minimize: false });
  project.index({ owner: 1, updatedAt: -1 });

  const history = new Schema({
    owner,
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    revision: { type: Number, required: true },
    format: { type: String, required: true, enum: ['html', 'zip'] },
    snapshot: { type: Schema.Types.Mixed, select: false },
    downloadable: { type: Boolean, default: false },
  }, { ...options, minimize: false });
  history.index({ owner: 1, project: 1, createdAt: -1 });
  history.index({ owner: 1, createdAt: -1 });

  const asset = new Schema({
    owner,
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    cloudinaryId: { type: String, match: /^canvasx\/[a-f0-9]{24}$/ },
    bytes: { type: Buffer, required() { return !this.cloudinaryId; }, select: false },
  }, options);
  asset.index({ owner: 1, project: 1 });

  return {
    User: db.model('User', user),
    Project: db.model('Project', project),
    Export: db.model('Export', history),
    Asset: db.model('Asset', asset),
  };
}
