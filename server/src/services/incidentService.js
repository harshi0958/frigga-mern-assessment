import Incident from "../models/Incident.js";
import Resource from "../models/Resource.js";

export async function listIncidents(userId, filters) {
  const resourceIds = await Resource.find({ owner: userId }).distinct("_id");
  const query = { resource: { $in: resourceIds } };
  for (const key of ["severity", "status"]) {
    if (filters[key]) query[key] = filters[key];
  }
  if (filters.q) {
    const search = new RegExp(filters.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [{ title: search }, { description: search }];
  }

  const [data, total] = await Promise.all([
    Incident.find(query)
      .populate("resource", "name provider region")
      .populate("reporter", "name email")
      .sort({ updatedAt: -1, _id: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .lean(),
    Incident.countDocuments(query),
  ]);
  return {
    data,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      pages: Math.ceil(total / filters.limit),
    },
  };
}

export async function incidentSummary(userId) {
  const resourceIds = await Resource.find({ owner: userId }).distinct("_id");
  const [total, byStatus, bySeverity, recent] = await Promise.all([
    Incident.countDocuments({ resource: { $in: resourceIds } }),
    Incident.aggregate([
      { $match: { resource: { $in: resourceIds } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: { resource: { $in: resourceIds } } },
      { $group: { _id: "$severity", count: { $sum: 1 } } },
    ]),
    Incident.find({ resource: { $in: resourceIds } })
      .populate("resource", "name")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);
  return {
    total,
    byStatus: Object.fromEntries(byStatus.map(({ _id, count }) => [_id, count])),
    bySeverity: Object.fromEntries(bySeverity.map(({ _id, count }) => [_id, count])),
    recent,
  };
}
