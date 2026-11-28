import express from 'express';
import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

const app = express();
app.use(express.json({ limit: '16kb' }));

const studentFields = { name: 'Student name', id: 'Student ID', phone: 'Phone number', zip: 'ZIP code' };
const courseFields = { id: 'Course ID', name: 'Course name' };
const enrollmentFields = { studentId: 'Student ID', courseId: 'Course ID' };

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function fieldsFrom(body, fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, label]) => {
    const value = typeof body?.[key] === 'string' ? body[key].trim() : '';
    if (!value) throw new RequestError(400, `${label} is required.`);
    if (value.length > 120) throw new RequestError(400, `${label} must be 120 characters or fewer.`);
    return [key, value];
  }));
}

function validator(fields) {
  return {
    $jsonSchema: {
      bsonType: 'object',
      required: Object.keys(fields),
      properties: Object.fromEntries(Object.keys(fields).map(key => [
        key, { bsonType: 'string', minLength: 1, maxLength: 120 }
      ]))
    }
  };
}

async function initialize(db, name, fields, index) {
  try {
    await db.createCollection(name, { validator: validator(fields) });
  } catch (error) {
    if (error.code !== 48) throw error;
  }
  const collection = db.collection(name);
  await collection.createIndex(index, { unique: true });
  return collection;
}

function mountApi(students, courses, enrollments) {
  const api = express.Router();
  const publicFields = { projection: { _id: 0 } };
  // Keep relationship changes in order on a single local server, including standalone MongoDB.
  let previousWrite = Promise.resolve();
  function write(handler) {
    return (req, res) => {
      const next = previousWrite.then(() => handler(req, res));
      previousWrite = next.catch(() => {});
      return next;
    };
  }

  function addRecord(collection, fields, duplicateMessage) {
    return write(async (req, res) => {
      const record = fieldsFrom(req.body, fields);
      try {
        await collection.insertOne({ ...record });
      } catch (error) {
        if (error.code === 11000) throw new RequestError(409, duplicateMessage);
        throw error;
      }
      res.status(201).json(record);
    });
  }

  function deleteRecord(collection, foreignKey, label) {
    return write(async (req, res) => {
      const { id } = req.params;
      if (!(await collection.findOne({ id }))) throw new RequestError(404, `${label} not found.`);
      // Remove dependent rows first so an interrupted delete cannot leave orphan enrollments.
      await enrollments.deleteMany({ [foreignKey]: id });
      await collection.deleteOne({ id });
      res.json({ message: `${label} deleted.` });
    });
  }

  api.get('/students', async (req, res) => {
    const search = req.query.search ?? '';
    if (typeof search !== 'string' || search.length > 120) {
      throw new RequestError(400, 'Enter a search of 120 characters or fewer.');
    }
    // Escape search text before using it as a literal, case-insensitive match.
    const literal = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = { $regex: literal, $options: 'i' };
    const filter = literal ? { $or: [{ name: match }, { id: match }] } : {};
    res.json(await students.find(filter, publicFields).sort({ name: 1, id: 1 }).toArray());
  });
  api.post('/students', addRecord(students, studentFields, 'That student ID already exists.'));
  api.delete('/students/:id', deleteRecord(students, 'studentId', 'Student'));

  api.get('/courses', async (req, res) => {
    res.json(await courses.find({}, publicFields).sort({ id: 1 }).toArray());
  });
  api.post('/courses', addRecord(courses, courseFields, 'That course ID already exists.'));
  api.delete('/courses/:id', deleteRecord(courses, 'courseId', 'Course'));

  api.post('/enrollments', write(async (req, res) => {
    const record = fieldsFrom(req.body, enrollmentFields);
    const [student, course] = await Promise.all([
      students.findOne({ id: record.studentId }),
      courses.findOne({ id: record.courseId })
    ]);
    if (!student || !course) throw new RequestError(404, 'Select an existing student and course.');
    try {
      await enrollments.insertOne({ ...record });
    } catch (error) {
      if (error.code === 11000) throw new RequestError(409, 'This student is already enrolled in that course.');
      throw error;
    }
    res.status(201).json(record);
  }));

  api.get('/courses/:id/students', async (req, res) => {
    const courseId = req.params.id;
    if (!(await courses.findOne({ id: courseId }))) throw new RequestError(404, 'Course not found.');
    const roster = await enrollments.aggregate([
      { $match: { courseId } },
      { $lookup: { from: students.collectionName, localField: 'studentId', foreignField: 'id', as: 'student' } },
      { $unwind: '$student' },
      { $replaceWith: '$student' },
      { $project: { _id: 0 } },
      { $sort: { name: 1, id: 1 } }
    ]).toArray();
    res.json(roster);
  });

  api.use((req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
  app.use('/api', api);
}

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
let client;
try {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in .env.');
  client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const db = client.db();
  const [students, courses, enrollments] = await Promise.all([
    initialize(db, 'students', studentFields, { id: 1 }),
    initialize(db, 'courses', courseFields, { id: 1 }),
    initialize(db, 'enrollments', enrollmentFields, { courseId: 1, studentId: 1 })
  ]);
  await enrollments.createIndex({ studentId: 1 });

  mountApi(students, courses, enrollments);
  app.use(express.static(dist));
  app.get(['/', '/students', '/courses', '/enrollments'], (req, res) => {
    res.sendFile('index.html', { root: dist });
  });
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof RequestError) return res.status(error.status).json({ error: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Send valid JSON.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
    if (error.code === 'ENOENT') return res.status(503).send('Run npm run build before starting the app.');
    console.error(error.message);
    res.status(500).json({ error: 'The server could not complete the request. Try again.' });
  });

  const port = process.env.PORT || 3000;
  const server = app.listen(port, '127.0.0.1', () => console.log(`Student Management System running at http://localhost:${port}`));
  server.on('error', async error => {
    console.error(`Could not start the server: ${error.message}`);
    await client.close();
    process.exitCode = 1;
  });
} catch (error) {
  console.error(`Startup failed: ${error.message} Ensure local MongoDB is running and check .env.`);
  await client?.close();
  process.exitCode = 1;
}
