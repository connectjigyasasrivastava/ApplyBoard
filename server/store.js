import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataFile = path.join(__dirname, 'applications.json');
const statuses = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

async function readData() {
  const content = await fs.readFile(dataFile, 'utf8');
  return JSON.parse(content);
}

async function writeData(applications) {
  await fs.writeFile(dataFile, JSON.stringify(applications, null, 2));
}

function badRequest(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function notFound(message) {
  const error = new Error(message);
  error.status = 404;
  return error;
}

function normalizePayload(payload, partial = false) {
  const fields = {
    company: payload.company?.trim(),
    role: payload.role?.trim(),
    location: payload.location?.trim() || 'Remote',
    type: payload.type?.trim() || 'Internship',
    status: payload.status || 'Saved',
    deadline: payload.deadline || '',
    link: payload.link?.trim() || '',
    contact: payload.contact?.trim() || '',
    notes: payload.notes?.trim() || '',
    salary: payload.salary?.trim() || '',
    skills: Array.isArray(payload.skills)
      ? payload.skills.map((skill) => String(skill).trim()).filter(Boolean)
      : String(payload.skills || '')
          .split(',')
          .map((skill) => skill.trim())
          .filter(Boolean)
  };

  if (!partial || payload.company !== undefined) {
    if (!fields.company || fields.company.length < 2) throw badRequest('Company name is required');
  }

  if (!partial || payload.role !== undefined) {
    if (!fields.role || fields.role.length < 2) throw badRequest('Role name is required');
  }

  if (fields.link && !/^https?:\/\//i.test(fields.link)) {
    throw badRequest('Application link must start with http:// or https://');
  }

  if (!statuses.includes(fields.status)) {
    throw badRequest('Status is not valid');
  }

  return fields;
}

function compareDeadline(a, b) {
  const aTime = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
  const bTime = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
  return aTime - bTime;
}

export async function getApplications(query = {}) {
  const applications = await readData();
  const search = String(query.search || '').toLowerCase();
  const status = String(query.status || 'All');
  const sort = String(query.sort || 'deadline');

  let result = applications.filter((application) => {
    const haystack = [
      application.company,
      application.role,
      application.location,
      application.contact,
      application.skills.join(' ')
    ]
      .join(' ')
      .toLowerCase();

    const matchesSearch = !search || haystack.includes(search);
    const matchesStatus = status === 'All' || application.status === status;
    return matchesSearch && matchesStatus;
  });

  if (sort === 'company') result = result.sort((a, b) => a.company.localeCompare(b.company));
  if (sort === 'status') result = result.sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status));
  if (sort === 'deadline') result = result.sort(compareDeadline);
  if (sort === 'newest') result = result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return result;
}

export async function createApplication(payload) {
  const applications = await readData();
  const now = new Date().toISOString();
  const application = {
    id: crypto.randomUUID(),
    ...normalizePayload(payload),
    createdAt: now,
    updatedAt: now
  };

  applications.unshift(application);
  await writeData(applications);
  return application;
}

export async function updateApplication(id, payload) {
  const applications = await readData();
  const index = applications.findIndex((application) => application.id === id);
  if (index === -1) throw notFound('Application not found');

  const current = applications[index];
  const updates = normalizePayload({ ...current, ...payload }, true);
  const next = {
    ...current,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  applications[index] = next;
  await writeData(applications);
  return next;
}

export async function deleteApplication(id) {
  const applications = await readData();
  const next = applications.filter((application) => application.id !== id);
  if (next.length === applications.length) throw notFound('Application not found');
  await writeData(next);
}

export async function getMetrics() {
  const applications = await readData();
  const today = new Date();
  const inSevenDays = new Date();
  inSevenDays.setDate(today.getDate() + 7);
  const byStatus = statuses.reduce((result, status) => {
    result[status] = applications.filter((application) => application.status === status).length;
    return result;
  }, {});
  const progressed = applications.filter((application) =>
    ['Assessment', 'Interview', 'Offer'].includes(application.status)
  ).length;
  const skillCounts = applications.reduce((result, application) => {
    application.skills.forEach((skill) => {
      result[skill] = (result[skill] || 0) + 1;
    });
    return result;
  }, {});
  const topSkills = Object.entries(skillCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({
      name,
      count,
      percent: applications.length ? Math.round((count / applications.length) * 100) : 0
    }));
  const nextDeadline = applications
    .filter((application) => application.deadline && new Date(application.deadline) >= today)
    .sort(compareDeadline)[0];

  return {
    total: applications.length,
    active: applications.filter((application) => !['Offer', 'Rejected'].includes(application.status)).length,
    interviews: applications.filter((application) => application.status === 'Interview').length,
    offers: applications.filter((application) => application.status === 'Offer').length,
    byStatus,
    responseRate: applications.length ? Math.round((progressed / applications.length) * 100) : 0,
    topSkills,
    nextDeadline: nextDeadline ? `${nextDeadline.company} · ${nextDeadline.deadline}` : null,
    urgent: applications.filter((application) => {
      if (!application.deadline) return false;
      const deadline = new Date(application.deadline);
      return deadline >= today && deadline <= inSevenDays;
    }).length
  };
}
