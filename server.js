const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/student_dashboard';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname));

// ==========================================
// 1. MONGODB SCHEMAS & MODELS (Mongoose)
// ==========================================
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  course: { type: String, default: 'Computer Engineering' },
  semester: { type: String, default: '6th Semester' },
  college: { type: String, default: 'Engineering Institute of Technology' },
  createdAt: { type: Date, default: Date.now }
});

const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subject: { type: String, default: 'General' },
  priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
  dueDate: { type: String, default: '' },
  status: { type: String, enum: ['To Do', 'In Progress', 'Completed'], default: 'To Do' },
  completed: { type: Boolean, default: false },
  userId: { type: String, default: 'demo_user' },
  createdAt: { type: Date, default: Date.now }
});

const SubjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  attendance: { type: Number, default: 85 },
  studyProgress: { type: Number, default: 70 },
  pendingAssignments: { type: Number, default: 1 },
  upcomingExam: { type: String, default: 'TBA' },
  color: { type: String, default: '#849B89' },
  userId: { type: String, default: 'demo_user' }
});

const NoteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  subject: { type: String, default: 'General' },
  isPinned: { type: Boolean, default: false },
  userId: { type: String, default: 'demo_user' },
  updatedAt: { type: Date, default: Date.now }
});

const GoalSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'weekly' },
  progress: { type: Number, default: 0 },
  deadline: { type: String, default: '' },
  userId: { type: String, default: 'demo_user' }
});

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: { type: String, enum: ['event', 'exam', 'assignment', 'task'], default: 'event' },
  date: { type: String, required: true }, // YYYY-MM-DD
  time: { type: String, default: '10:00 AM' },
  subject: { type: String, default: 'General' },
  userId: { type: String, default: 'demo_user' }
});

const TimetableSchema = new mongoose.Schema({
  day: { type: String, required: true }, // Monday, Tuesday, etc.
  time: { type: String, required: true }, // e.g. "09:00 AM - 10:00 AM"
  subject: { type: String, required: true },
  room: { type: String, default: 'Hall A' },
  isBreak: { type: Boolean, default: false },
  userId: { type: String, default: 'demo_user' }
});

const ProductivitySchema = new mongoose.Schema({
  todayStudyMinutes: { type: Number, default: 205 }, // 3h 25m
  streakDays: { type: Number, default: 7 },
  subjectStudyTime: {
    type: Map,
    of: Number,
    default: {
      'Digital Image Processing': 85,
      'Internet Programming': 60,
      'Software Engineering': 45,
      'Computer Networks': 15
    }
  },
  userId: { type: String, default: 'demo_user' },
  lastUpdated: { type: Date, default: Date.now }
});

let User, Task, Subject, Note, Goal, Event, Timetable, Productivity;
try {
  User = mongoose.model('User', UserSchema);
  Task = mongoose.model('Task', TaskSchema);
  Subject = mongoose.model('Subject', SubjectSchema);
  Note = mongoose.model('Note', NoteSchema);
  Goal = mongoose.model('Goal', GoalSchema);
  Event = mongoose.model('Event', EventSchema);
  Timetable = mongoose.model('Timetable', TimetableSchema);
  Productivity = mongoose.model('Productivity', ProductivitySchema);
} catch (e) {
  // Models already defined
}

// ==========================================
// 2. RESILIENT DATA STORE (MongoDB + Zero-Config Fallback)
// ==========================================
let isMongoConnected = false;
const DATA_FILE = path.join(__dirname, 'data.json');

// Default initial dataset tailored for a Computer Engineering student
const initialSeedData = {
  users: [
    {
      _id: 'user_1',
      name: 'Alex Morgan',
      email: 'alex.morgan@college.edu',
      password: 'password123',
      course: 'B.Tech Computer Engineering',
      semester: '6th Semester',
      college: 'Apex Institute of Technology',
      createdAt: new Date()
    }
  ],
  tasks: [
    {
      _id: 'task_1',
      title: 'Complete Unit 2 spatial filtering assignment',
      subject: 'Digital Image Processing',
      priority: 'High',
      dueDate: '2026-09-12',
      status: 'In Progress',
      completed: false,
      userId: 'user_1',
      createdAt: new Date()
    },
    {
      _id: 'task_2',
      title: 'Review Express router middleware & MongoDB schema notes',
      subject: 'Internet Programming',
      priority: 'High',
      dueDate: '2026-09-10',
      status: 'Completed',
      completed: true,
      userId: 'user_1',
      createdAt: new Date()
    },
    {
      _id: 'task_3',
      title: 'Prepare SRS document for Agile team review',
      subject: 'Software Engineering',
      priority: 'Medium',
      dueDate: '2026-09-14',
      status: 'To Do',
      completed: false,
      userId: 'user_1',
      createdAt: new Date()
    },
    {
      _id: 'task_4',
      title: 'Simulate packet routing in Cisco Packet Tracer',
      subject: 'Computer Networks',
      priority: 'Low',
      dueDate: '2026-09-16',
      status: 'To Do',
      completed: false,
      userId: 'user_1',
      createdAt: new Date()
    },
    {
      _id: 'task_5',
      title: 'Submit Lab experiment 4 on Histogram Equalization',
      subject: 'Digital Image Processing',
      priority: 'High',
      dueDate: '2026-09-11',
      status: 'Completed',
      completed: true,
      userId: 'user_1',
      createdAt: new Date()
    },
    {
      _id: 'task_6',
      title: 'Solve previous year mid-term papers',
      subject: 'Internet Programming',
      priority: 'Medium',
      dueDate: '2026-09-15',
      status: 'Completed',
      completed: true,
      userId: 'user_1',
      createdAt: new Date()
    }
  ],
  subjects: [
    {
      _id: 'subj_1',
      name: 'Digital Image Processing',
      attendance: 88,
      studyProgress: 80,
      pendingAssignments: 2,
      upcomingExam: '15 Sept',
      color: '#6E8873',
      userId: 'user_1'
    },
    {
      _id: 'subj_2',
      name: 'Internet Programming',
      attendance: 92,
      studyProgress: 85,
      pendingAssignments: 1,
      upcomingExam: '18 Sept',
      color: '#5B7B94',
      userId: 'user_1'
    },
    {
      _id: 'subj_3',
      name: 'Software Engineering',
      attendance: 84,
      studyProgress: 70,
      pendingAssignments: 1,
      upcomingExam: '22 Sept',
      color: '#94806A',
      userId: 'user_1'
    },
    {
      _id: 'subj_4',
      name: 'Computer Networks',
      attendance: 85,
      studyProgress: 65,
      pendingAssignments: 0,
      upcomingExam: '25 Sept',
      color: '#7F789A',
      userId: 'user_1'
    }
  ],
  notes: [
    {
      _id: 'note_1',
      title: 'DIP: Histogram Equalization & Spatial Filtering',
      content: 'Formula: s_k = T(r_k) = (L - 1) * sum_{j=0}^k (n_j / MN). High-boost filtering enhances high frequency components while retaining low frequencies.',
      subject: 'Digital Image Processing',
      isPinned: true,
      userId: 'user_1',
      updatedAt: new Date()
    },
    {
      _id: 'note_2',
      title: 'Express REST & Mongoose Hooks Quick Cheatsheet',
      content: 'Remember to use next() in custom middleware. Schema.pre("save") is executed prior to validation. Use populate() for foreign key references.',
      subject: 'Internet Programming',
      isPinned: true,
      userId: 'user_1',
      updatedAt: new Date()
    },
    {
      _id: 'note_3',
      title: 'Agile vs Waterfall Tradeoffs for Viva',
      content: 'Agile is iterative and adapts to changing requirements. Waterfall is sequential with rigid phases. Scrum uses sprints of 2-4 weeks.',
      subject: 'Software Engineering',
      isPinned: false,
      userId: 'user_1',
      updatedAt: new Date()
    }
  ],
  goals: [
    {
      _id: 'goal_1',
      title: 'Complete Unit 2 of DIP (Spatial Filtering & Transforms)',
      type: 'weekly',
      progress: 70,
      deadline: '15 September',
      userId: 'user_1'
    },
    {
      _id: 'goal_2',
      title: 'Build Complete MEAN Stack CRUD Project',
      type: 'monthly',
      progress: 90,
      deadline: '20 September',
      userId: 'user_1'
    },
    {
      _id: 'goal_3',
      title: 'Revise 2 chapters of Computer Networks (TCP/IP & OSI)',
      type: 'daily',
      progress: 40,
      deadline: 'Tonight 10 PM',
      userId: 'user_1'
    }
  ],
  events: [
    {
      _id: 'evt_1',
      title: 'Digital Image Processing Mid-Term Exam',
      type: 'exam',
      date: '2026-09-15',
      time: '10:00 AM',
      subject: 'Digital Image Processing',
      userId: 'user_1'
    },
    {
      _id: 'evt_2',
      title: 'Internet Programming Project Submission',
      type: 'assignment',
      date: '2026-09-18',
      time: '04:00 PM',
      subject: 'Internet Programming',
      userId: 'user_1'
    },
    {
      _id: 'evt_3',
      title: 'IEEE Student Chapter Technical Webinar',
      type: 'event',
      date: '2026-09-20',
      time: '02:00 PM',
      subject: 'General',
      userId: 'user_1'
    },
    {
      _id: 'evt_4',
      title: 'Software Engineering Sprint Review',
      type: 'task',
      date: '2026-09-22',
      time: '11:30 AM',
      subject: 'Software Engineering',
      userId: 'user_1'
    }
  ],
  timetable: [
    { _id: 'tt_1', day: 'Monday', time: '09:00 AM - 10:00 AM', subject: 'Digital Image Processing', room: 'Lab 301', isBreak: false, userId: 'user_1' },
    { _id: 'tt_2', day: 'Monday', time: '10:00 AM - 11:00 AM', subject: 'Internet Programming', room: 'Lab 204', isBreak: false, userId: 'user_1' },
    { _id: 'tt_3', day: 'Monday', time: '11:00 AM - 11:30 AM', subject: 'Morning Tea Break', room: 'Cafeteria', isBreak: true, userId: 'user_1' },
    { _id: 'tt_4', day: 'Monday', time: '11:30 AM - 12:30 PM', subject: 'Software Engineering', room: 'Room 402', isBreak: false, userId: 'user_1' },
    { _id: 'tt_5', day: 'Monday', time: '12:30 PM - 01:30 PM', subject: 'Computer Networks', room: 'Room 405', isBreak: false, userId: 'user_1' },
    { _id: 'tt_6', day: 'Tuesday', time: '09:00 AM - 10:00 AM', subject: 'Internet Programming', room: 'Lab 204', isBreak: false, userId: 'user_1' },
    { _id: 'tt_7', day: 'Tuesday', time: '10:00 AM - 11:00 AM', subject: 'Digital Image Processing', room: 'Lab 301', isBreak: false, userId: 'user_1' },
    { _id: 'tt_8', day: 'Tuesday', time: '11:00 AM - 11:30 AM', subject: 'Tea Break', room: 'Cafeteria', isBreak: true, userId: 'user_1' },
    { _id: 'tt_9', day: 'Tuesday', time: '11:30 AM - 12:30 PM', subject: 'Software Engineering Lab', room: 'Lab 102', isBreak: false, userId: 'user_1' },
    { _id: 'tt_10', day: 'Wednesday', time: '09:00 AM - 10:00 AM', subject: 'Digital Image Processing', room: 'Lab 301', isBreak: false, userId: 'user_1' },
    { _id: 'tt_11', day: 'Wednesday', time: '10:00 AM - 11:00 AM', subject: 'Internet Programming', room: 'Lab 204', isBreak: false, userId: 'user_1' },
    { _id: 'tt_12', day: 'Wednesday', time: '11:00 AM - 11:30 AM', subject: 'Tea Break', room: 'Cafeteria', isBreak: true, userId: 'user_1' },
    { _id: 'tt_13', day: 'Wednesday', time: '11:30 AM - 12:30 PM', subject: 'Software Engineering', room: 'Room 402', isBreak: false, userId: 'user_1' },
    { _id: 'tt_14', day: 'Thursday', time: '09:00 AM - 10:00 AM', subject: 'Computer Networks', room: 'Room 405', isBreak: false, userId: 'user_1' },
    { _id: 'tt_15', day: 'Thursday', time: '10:00 AM - 11:00 AM', subject: 'Internet Programming', room: 'Lab 204', isBreak: false, userId: 'user_1' },
    { _id: 'tt_16', day: 'Friday', time: '09:00 AM - 10:00 AM', subject: 'Digital Image Processing', room: 'Lab 301', isBreak: false, userId: 'user_1' },
    { _id: 'tt_17', day: 'Friday', time: '10:00 AM - 11:00 AM', subject: 'Software Engineering', room: 'Room 402', isBreak: false, userId: 'user_1' }
  ],
  productivity: {
    todayStudyMinutes: 205, // 3h 25m
    streakDays: 7,
    subjectStudyTime: {
      'Digital Image Processing': 85,
      'Internet Programming': 60,
      'Software Engineering': 45,
      'Computer Networks': 15
    },
    weeklyHours: [3.5, 4.0, 3.2, 4.5, 3.4, 2.5, 3.4] // Mon-Sun
  }
};

// Local storage helper
function loadLocalData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialSeedData, null, 2));
    return JSON.parse(JSON.stringify(initialSeedData));
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    return JSON.parse(JSON.stringify(initialSeedData));
  }
}

function saveLocalData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Connect to MongoDB
mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 2000
}).then(async () => {
  isMongoConnected = true;
  console.log('✅ [MongoDB] Successfully connected to MongoDB at:', MONGODB_URI);
  
  // Seed MongoDB if empty
  const count = await Task.countDocuments();
  if (count === 0) {
    console.log('🌱 Seeding initial student data into MongoDB collections...');
    await User.insertMany(initialSeedData.users);
    await Task.insertMany(initialSeedData.tasks);
    await Subject.insertMany(initialSeedData.subjects);
    await Note.insertMany(initialSeedData.notes);
    await Goal.insertMany(initialSeedData.goals);
    await Event.insertMany(initialSeedData.events);
    await Timetable.insertMany(initialSeedData.timetable);
    console.log('✅ Seed completed successfully in MongoDB.');
  }
}).catch((err) => {
  isMongoConnected = false;
  console.log('ℹ️  [MongoDB] Local daemon not running on port 27017.');
  console.log('⚡ [Zero-Config Fallback] Activated local persistent storage (data.json).');
  console.log('   Dashboard is 100% functional, persistent, and ready for viva demonstration!');
  loadLocalData();
});

// Helper DB layer to transparently handle MongoDB or local fallback
const db = {
  async get(collection) {
    if (isMongoConnected) {
      const modelMap = { tasks: Task, subjects: Subject, notes: Note, goals: Goal, events: Event, timetable: Timetable, users: User };
      if (modelMap[collection]) {
        return await modelMap[collection].find({});
      }
    }
    const data = loadLocalData();
    return data[collection] || [];
  },

  async getById(collection, id) {
    if (isMongoConnected) {
      const modelMap = { tasks: Task, subjects: Subject, notes: Note, goals: Goal, events: Event, timetable: Timetable, users: User };
      if (modelMap[collection]) {
        return await modelMap[collection].findById(id);
      }
    }
    const data = loadLocalData();
    return (data[collection] || []).find(item => item._id === id);
  },

  async insert(collection, item) {
    if (isMongoConnected) {
      const modelMap = { tasks: Task, subjects: Subject, notes: Note, goals: Goal, events: Event, timetable: Timetable, users: User };
      if (modelMap[collection]) {
        return await modelMap[collection].create(item);
      }
    }
    const data = loadLocalData();
    if (!item._id) {
      item._id = `${collection.slice(0, 4)}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    }
    if (!item.createdAt) item.createdAt = new Date();
    if (!data[collection]) data[collection] = [];
    data[collection].push(item);
    saveLocalData(data);
    return item;
  },

  async update(collection, id, updates) {
    if (isMongoConnected) {
      const modelMap = { tasks: Task, subjects: Subject, notes: Note, goals: Goal, events: Event, timetable: Timetable, users: User };
      if (modelMap[collection]) {
        return await modelMap[collection].findByIdAndUpdate(id, updates, { new: true });
      }
    }
    const data = loadLocalData();
    const list = data[collection] || [];
    const index = list.findIndex(item => item._id === id);
    if (index !== -1) {
      list[index] = { ...list[index], ...updates };
      saveLocalData(data);
      return list[index];
    }
    return null;
  },

  async remove(collection, id) {
    if (isMongoConnected) {
      const modelMap = { tasks: Task, subjects: Subject, notes: Note, goals: Goal, events: Event, timetable: Timetable, users: User };
      if (modelMap[collection]) {
        return await modelMap[collection].findByIdAndDelete(id);
      }
    }
    const data = loadLocalData();
    const list = data[collection] || [];
    data[collection] = list.filter(item => item._id !== id);
    saveLocalData(data);
    return { success: true };
  }
};

// ==========================================
// 3. REST API ROUTES
// ==========================================

// Health & Status
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    storageMode: isMongoConnected ? 'MongoDB (Mongoose)' : 'Local Resilient Store (data.json)',
    serverTime: new Date()
  });
});

// --- AUTHENTICATION ROUTES ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, course, semester, college } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const users = await db.get('users');
    const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const newUser = await db.insert('users', {
      name,
      email,
      password,
      course: course || 'Computer Engineering',
      semester: semester || '1st Semester',
      college: college || 'Engineering College'
    });

    res.status(201).json({
      message: 'Registration successful',
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        course: newUser.course,
        semester: newUser.semester,
        college: newUser.college
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const users = await db.get('users');
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user || user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      message: 'Login successful',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        course: user.course,
        semester: user.semester,
        college: user.college
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const users = await db.get('users');
  const user = users[0] || initialSeedData.users[0];
  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    course: user.course,
    semester: user.semester,
    college: user.college
  });
});

// --- TASK ROUTES ---
app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await db.get('tasks');
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tasks', async (req, res) => {
  try {
    const { title, subject, priority, dueDate, status } = req.body;
    if (!title) return res.status(400).json({ error: 'Task title is required' });

    const newTask = await db.insert('tasks', {
      title,
      subject: subject || 'General',
      priority: priority || 'Medium',
      dueDate: dueDate || '',
      status: status || 'To Do',
      completed: status === 'Completed'
    });
    res.status(201).json(newTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/tasks/:id', async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.completed !== undefined && updates.status === undefined) {
      updates.status = updates.completed ? 'Completed' : 'To Do';
    } else if (updates.status !== undefined && updates.completed === undefined) {
      updates.completed = updates.status === 'Completed';
    }
    const updated = await db.update('tasks', req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Task not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/tasks/:id', async (req, res) => {
  try {
    await db.remove('tasks', req.params.id);
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SUBJECT ROUTES ---
app.get('/api/subjects', async (req, res) => {
  try {
    const subjects = await db.get('subjects');
    res.json(subjects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/subjects', async (req, res) => {
  try {
    const { name, attendance, studyProgress, pendingAssignments, upcomingExam, color } = req.body;
    if (!name) return res.status(400).json({ error: 'Subject name is required' });

    const newSubj = await db.insert('subjects', {
      name,
      attendance: Number(attendance) || 80,
      studyProgress: Number(studyProgress) || 50,
      pendingAssignments: Number(pendingAssignments) || 0,
      upcomingExam: upcomingExam || 'TBA',
      color: color || '#6E8873'
    });
    res.status(201).json(newSubj);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/subjects/:id', async (req, res) => {
  try {
    const updated = await db.update('subjects', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Subject not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/subjects/:id', async (req, res) => {
  try {
    await db.remove('subjects', req.params.id);
    res.json({ message: 'Subject deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- NOTES ROUTES ---
app.get('/api/notes', async (req, res) => {
  try {
    const notes = await db.get('notes');
    // Sort pinned notes to top
    const sorted = [...notes].sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
    res.json(sorted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notes', async (req, res) => {
  try {
    const { title, content, subject, isPinned } = req.body;
    if (!title) return res.status(400).json({ error: 'Note title is required' });

    const newNote = await db.insert('notes', {
      title,
      content: content || '',
      subject: subject || 'General',
      isPinned: Boolean(isPinned),
      updatedAt: new Date()
    });
    res.status(201).json(newNote);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/notes/:id', async (req, res) => {
  try {
    const updates = { ...req.body, updatedAt: new Date() };
    const updated = await db.update('notes', req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Note not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/notes/:id', async (req, res) => {
  try {
    await db.remove('notes', req.params.id);
    res.json({ message: 'Note deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- GOALS ROUTES ---
app.get('/api/goals', async (req, res) => {
  try {
    const goals = await db.get('goals');
    res.json(goals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/goals', async (req, res) => {
  try {
    const { title, type, progress, deadline } = req.body;
    if (!title) return res.status(400).json({ error: 'Goal title is required' });

    const newGoal = await db.insert('goals', {
      title,
      type: type || 'weekly',
      progress: Math.min(100, Math.max(0, Number(progress) || 0)),
      deadline: deadline || 'End of week'
    });
    res.status(201).json(newGoal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/goals/:id', async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.progress !== undefined) {
      updates.progress = Math.min(100, Math.max(0, Number(updates.progress)));
    }
    const updated = await db.update('goals', req.params.id, updates);
    if (!updated) return res.status(404).json({ error: 'Goal not found' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/goals/:id', async (req, res) => {
  try {
    await db.remove('goals', req.params.id);
    res.json({ message: 'Goal deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CALENDAR & EVENTS ROUTES ---
app.get('/api/events', async (req, res) => {
  try {
    const events = await db.get('events');
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/events', async (req, res) => {
  try {
    const { title, type, date, time, subject } = req.body;
    if (!title || !date) return res.status(400).json({ error: 'Title and Date are required' });

    const newEvent = await db.insert('events', {
      title,
      type: type || 'event',
      date,
      time: time || '10:00 AM',
      subject: subject || 'General'
    });
    res.status(201).json(newEvent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/events/:id', async (req, res) => {
  try {
    await db.remove('events', req.params.id);
    res.json({ message: 'Event deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TIMETABLE ROUTES ---
app.get('/api/timetable', async (req, res) => {
  try {
    const timetable = await db.get('timetable');
    res.json(timetable);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/timetable', async (req, res) => {
  try {
    const { day, time, subject, room, isBreak } = req.body;
    if (!day || !time || !subject) {
      return res.status(400).json({ error: 'Day, time and subject are required' });
    }

    const entry = await db.insert('timetable', {
      day,
      time,
      subject,
      room: room || 'Room 101',
      isBreak: Boolean(isBreak)
    });
    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/timetable/:id', async (req, res) => {
  try {
    await db.remove('timetable', req.params.id);
    res.json({ message: 'Timetable entry removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PRODUCTIVITY & FOCUS STATS ---
app.get('/api/productivity', async (req, res) => {
  try {
    const data = loadLocalData();
    const tasks = await db.get('tasks');
    const subjects = await db.get('subjects');

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.completed || t.status === 'Completed').length;
    const pendingTasks = totalTasks - completedTasks;

    // Overall attendance calculation
    const avgAttendance = subjects.length
      ? Math.round(subjects.reduce((sum, s) => sum + (s.attendance || 0), 0) / subjects.length)
      : 85;

    res.json({
      studyMinutesToday: (data.productivity && data.productivity.todayStudyMinutes) || 205,
      streakDays: (data.productivity && data.productivity.streakDays) || 7,
      attendanceOverall: avgAttendance,
      tasksSummary: {
        total: totalTasks,
        completed: completedTasks,
        pending: pendingTasks
      },
      subjectStudyTime: (data.productivity && data.productivity.subjectStudyTime) || {},
      weeklyHours: (data.productivity && data.productivity.weeklyHours) || [3.5, 4.0, 3.2, 4.5, 3.4, 2.5, 3.4]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/productivity/study-time', async (req, res) => {
  try {
    const { minutes, subject } = req.body;
    const addedMinutes = Number(minutes) || 25;
    const data = loadLocalData();

    if (!data.productivity) {
      data.productivity = { ...initialSeedData.productivity };
    }

    data.productivity.todayStudyMinutes = (data.productivity.todayStudyMinutes || 0) + addedMinutes;

    if (subject) {
      if (!data.productivity.subjectStudyTime) data.productivity.subjectStudyTime = {};
      data.productivity.subjectStudyTime[subject] = (data.productivity.subjectStudyTime[subject] || 0) + addedMinutes;
    }

    saveLocalData(data);
    res.json({
      message: 'Study time recorded',
      todayStudyMinutes: data.productivity.todayStudyMinutes,
      subjectStudyTime: data.productivity.subjectStudyTime
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reset & Seed endpoint for testing / viva demo
app.post('/api/seed', (req, res) => {
  saveLocalData(initialSeedData);
  res.json({ message: 'Database reset to initial college seed data' });
});

// SPA/404 fallback
app.use((req, res) => {
  const knownAssets = ['/', '/index.html'];
  if (knownAssets.indexOf(req.path) !== -1) {
    return res.sendFile(path.join(__dirname, 'index.html'));
  }
  if (!req.path.startsWith('/api/')) {
    return res.status(404).sendFile(path.join(__dirname, '404.html'));
  }
  res.status(404).json({ error: 'Not found' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🎓 Student Productivity Dashboard Backend Online`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`📁 Static files served from: ${__dirname}`);
  console.log(`====================================================`);
});
