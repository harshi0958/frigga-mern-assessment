import Incident from "../models/Incident.js";
import Resource from "../models/Resource.js";
import AppError from "../utils/AppError.js";
import { listIncidents } from "../services/incidentService.js";

const transitions = {
  open: ["investigating", "resolved"],
  investigating: ["open", "resolved"],
  resolved: ["open"],
};

export async function list(req, res, next) {
  try {
    return res.json(await listIncidents(req.user.id, req.validated.query));
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const { resource: resourceId, ...fields } = req.validated.body;
    const resource = await Resource.findOne({ _id: resourceId, owner: req.user.id }).select("_id");
    if (!resource) throw new AppError("Resource not found", 404);
    const incident = await Incident.create({
      ...fields,
      resource: resource._id,
      reporter: req.user.id,
    });
    return res.status(201).json({ data: incident });
  } catch (error) {
    return next(error);
  }
}

export async function get(req, res, next) {
  try {
    const resourceIds = await Resource.find({ owner: req.user.id }).distinct("_id");
    const incident = await Incident.findOne({
      _id: req.validated.params.id,
      resource: { $in: resourceIds },
    })
      .populate("resource", "name provider region")
      .populate("reporter", "name email")
      .lean();
    if (!incident) throw new AppError("Incident not found", 404);
    return res.json({ data: incident });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const resourceIds = await Resource.find({ owner: req.user.id }).distinct("_id");
    const incident = await Incident.findOne({
      _id: req.validated.params.id,
      resource: { $in: resourceIds },
    });
    if (!incident) throw new AppError("Incident not found", 404);

    const updates = req.validated.body;
    if (updates.status && updates.status !== incident.status) {
      if (!transitions[incident.status]?.includes(updates.status)) {
        throw new AppError(`Cannot change incident from ${incident.status} to ${updates.status}`, 400);
      }
      if (updates.status === "resolved" && !(updates.resolution ?? incident.resolution).trim()) {
        throw new AppError("A resolution is required to resolve an incident", 400);
      }
      incident.status = updates.status;
      incident.resolvedAt = updates.status === "resolved" ? new Date() : null;
    }
    for (const field of ["title", "severity", "description", "resolution"]) {
      if (updates[field] !== undefined) incident[field] = updates[field];
    }
    await incident.save();
    return res.json({ data: incident });
  } catch (error) {
    return next(error);
  }
}
