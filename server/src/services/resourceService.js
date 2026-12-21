import Incident from "../models/Incident.js";
import Resource from "../models/Resource.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listResources(userId, filters) {
  const query = { owner: userId };
  for (const key of ["provider", "environment", "status"]) {
    if (filters[key]) query[key] = filters[key];
  }
  if (filters.q) {
    const search = new RegExp(escapeRegex(filters.q), "i");
    query.$or = [{ name: search }, { type: search }, { region: search }];
  }

  const [data, total] = await Promise.all([
    Resource.find(query)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .lean(),
    Resource.countDocuments(query),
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

export async function resourceSummary(userId) {
  const [total, byStatus] = await Promise.all([
    Resource.countDocuments({ owner: userId }),
    Resource.aggregate([
      { $match: { owner: userId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);
  return {
    total,
    byStatus: Object.fromEntries(byStatus.map(({ _id, count }) => [_id, count])),
  };
}

export async function removeResource(userId, resourceId) {
  const existingIncidents = await Incident.exists({ resource: resourceId });
  if (existingIncidents) {
    return { conflict: true };
  }
  const resource = await Resource.findOneAndDelete({ _id: resourceId, owner: userId });
  return { resource };
}
