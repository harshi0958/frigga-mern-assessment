import Resource from "../models/Resource.js";
import AppError from "../utils/AppError.js";
import {
  listResources,
  removeResource,
  resourceSummary,
} from "../services/resourceService.js";
import { incidentSummary } from "../services/incidentService.js";

export async function list(req, res, next) {
  try {
    return res.json(await listResources(req.user.id, req.validated.query));
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const resource = await Resource.create({
      ...req.validated.body,
      owner: req.user.id,
    });
    return res.status(201).json({ data: resource });
  } catch (error) {
    return next(error);
  }
}

export async function get(req, res, next) {
  try {
    const resource = await Resource.findOne({
      _id: req.validated.params.id,
      owner: req.user.id,
    }).lean();
    if (!resource) throw new AppError("Resource not found", 404);
    return res.json({ data: resource });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const resource = await Resource.findOneAndUpdate(
      { _id: req.validated.params.id, owner: req.user.id },
      { $set: req.validated.body },
      { new: true, runValidators: true },
    );
    if (!resource) throw new AppError("Resource not found", 404);
    return res.json({ data: resource });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req, res, next) {
  try {
    const result = await removeResource(req.user.id, req.validated.params.id);
    if (result.conflict) {
      throw new AppError("Resolve or delete linked incidents before deleting this resource", 409);
    }
    if (!result.resource) throw new AppError("Resource not found", 404);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}

export async function summary(req, res, next) {
  try {
    return res.json({
      resources: await resourceSummary(req.user.id),
      incidents: await incidentSummary(req.user.id),
    });
  } catch (error) {
    return next(error);
  }
}
