const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const assets = [
  'index.html',
  '404.html',
  'style.css',
  'app.js',
  'dashboard-services.js',
  'config.js',
  'data.json'
];

for (const file of assets) {
  fs.copyFileSync(path.join(root, file), path.join(dist, file));
}

fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

const enableSeedData = String(process.env.STUDENT_ENABLE_SEED_DATA || 'true').toLowerCase() !== 'false';
const apiBaseUrl = String(process.env.STUDENT_API_BASE_URL || '/api').replace(/\/$/, '');
const configuredTimeout = Number(process.env.STUDENT_API_TIMEOUT);
const apiTimeout = Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 15000;
const endpoints = {
  tasks: process.env.STUDENT_API_TASKS_ENDPOINT || '/tasks',
  subjects: process.env.STUDENT_API_SUBJECTS_ENDPOINT || '/subjects',
  notes: process.env.STUDENT_API_NOTES_ENDPOINT || '/notes',
  goals: process.env.STUDENT_API_GOALS_ENDPOINT || '/goals',
  events: process.env.STUDENT_API_EVENTS_ENDPOINT || '/events',
  timetable: process.env.STUDENT_API_TIMETABLE_ENDPOINT || '/timetable',
  productivity: process.env.STUDENT_API_PRODUCTIVITY_ENDPOINT || '/productivity',
  login: process.env.STUDENT_API_LOGIN_ENDPOINT || '/auth/login',
  register: process.env.STUDENT_API_REGISTER_ENDPOINT || '/auth/register'
};

const generatedConfig =
  '(function(){\n' +
  '  window.StudentDashboardConfig = {\n' +
  '    apiBaseUrl: ' + JSON.stringify(apiBaseUrl) + ',\n' +
  '    enableSeedData: ' + JSON.stringify(enableSeedData) + ',\n' +
    '    apiTimeout: ' + apiTimeout + ',\n' +
    '    endpoints: ' + JSON.stringify(endpoints) + '\n' +
  '  };\n' +
  '})();\n';

fs.writeFileSync(path.join(dist, 'config.js'), generatedConfig);
console.log('Built static StudentHub dashboard in dist/');
console.log('Seed data: ' + (enableSeedData ? 'enabled' : 'disabled'));
