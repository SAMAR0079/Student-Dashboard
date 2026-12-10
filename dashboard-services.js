(function (angular) {
  'use strict';

  const app = angular.module('studentApp', []);

  app.factory('ApiClient', ['$http', '$q', function ($http, $q) {
    const config = window.StudentDashboardConfig || {};
    const baseUrl = (config.apiBaseUrl || '/api').replace(/\/$/, '');
    const timeout = Number(config.apiTimeout) || 15000;

    function normalizeError(error) {
      if (!error) return { status: 0, message: 'Network connection unavailable.' };
      if (error.status === 401) return { status: 401, message: 'Your session has expired. Please sign in again.' };
      if (error.status === 403) return { status: 403, message: 'You are not authorized to perform this action.' };
      if (error.status === 0) return { status: 0, message: 'Unable to reach the server. Check your connection and try again.' };
      return {
        status: error.status,
        message: error.data && (error.data.error || error.data.message)
          ? (error.data.error || error.data.message)
          : 'The request could not be completed.'
      };
    }

    function request(method, endpoint, data) {
      const options = {
        method: method,
        url: baseUrl + endpoint,
        timeout: timeout,
        headers: { 'Accept': 'application/json' }
      };
      if (data !== undefined) {
        options.data = data;
        if (!(window.FormData && data instanceof window.FormData)) {
          options.headers['Content-Type'] = 'application/json';
        }
      }
      const token = window.localStorage.getItem('student_dashboard_token');
      if (token) options.headers['Authorization'] = 'Bearer ' + token;

      return $http(options).catch(function (error) {
        return $q.reject(normalizeError(error));
      });
    }

    return {
      get: function (endpoint) { return request('GET', endpoint); },
      post: function (endpoint, data) { return request('POST', endpoint, data); },
      put: function (endpoint, data) { return request('PUT', endpoint, data); },
      delete: function (endpoint) { return request('DELETE', endpoint); }
    };
  }]);

  app.factory('DashboardDataService', ['$http', '$q', 'ApiClient', function ($http, $q, ApiClient) {
    const config = window.StudentDashboardConfig || {};
    const seedEnabled = config.enableSeedData !== false;
    let seedData = null;

    function clone(value) {
      return JSON.parse(JSON.stringify(value));
    }

    function loadSeed() {
      if (seedData) return $q.when(clone(seedData));
      return $http.get('data.json').then(function (response) {
        seedData = clone(response.data);
        return clone(seedData);
      });
    }

    function seedCollection(name) {
      return loadSeed().then(function (data) {
        seedData = data;
        return { data: clone(seedData[name] || []) };
      });
    }

    function seedMutation(name, method, id, payload) {
      return loadSeed().then(function () {
        seedData[name] = seedData[name] || [];
        let result;

        if (method === 'POST') {
          result = clone(payload);
          result._id = name + '_' + Date.now();
          seedData[name].unshift(result);
        } else if (method === 'PUT') {
          const index = seedData[name].findIndex(function (item) { return item._id === id; });
          if (index === -1) return $q.reject({ status: 404, message: 'Record not found.' });
          seedData[name][index] = Object.assign({}, seedData[name][index], payload);
          result = clone(seedData[name][index]);
        } else if (method === 'DELETE') {
          seedData[name] = seedData[name].filter(function (item) { return item._id !== id; });
          result = { deleted: true };
        }
        return { data: result };
      });
    }

    const endpoints = config.endpoints || {
      tasks: '/tasks', subjects: '/subjects', notes: '/notes', goals: '/goals',
      events: '/events', timetable: '/timetable', productivity: '/productivity',
      login: '/auth/login', register: '/auth/register'
    };

    function collection(name) {
      return seedEnabled ? seedCollection(name) : ApiClient.get(endpoints[name]);
    }

    function mutate(name, method, id, payload) {
      return seedEnabled
        ? seedMutation(name, method, id, payload)
        : ApiClient[method === 'POST' ? 'post' : method === 'PUT' ? 'put' : 'delete'](
            endpoints[name] + (id ? '/' + encodeURIComponent(id) : ''),
            payload
          );
    }

    return {
      seedEnabled: seedEnabled,
      loadAll: function () {
        if (!seedEnabled) return null;
        return loadSeed();
      },
      getTasks: function () { return collection('tasks'); },
      saveTask: function (task, id) { return mutate('tasks', id ? 'PUT' : 'POST', id, task); },
      deleteTask: function (id) { return mutate('tasks', 'DELETE', id); },
      getSubjects: function () { return collection('subjects'); },
      saveSubject: function (subject, id) { return mutate('subjects', id ? 'PUT' : 'POST', id, subject); },
      deleteSubject: function (id) { return mutate('subjects', 'DELETE', id); },
      getNotes: function () { return collection('notes'); },
      saveNote: function (note, id) { return mutate('notes', id ? 'PUT' : 'POST', id, note); },
      deleteNote: function (id) { return mutate('notes', 'DELETE', id); },
      getGoals: function () { return collection('goals'); },
      saveGoal: function (goal, id) { return mutate('goals', id ? 'PUT' : 'POST', id, goal); },
      deleteGoal: function (id) { return mutate('goals', 'DELETE', id); },
      getEvents: function () { return collection('events'); },
      saveEvent: function (event) { return mutate('events', 'POST', null, event); },
      deleteEvent: function (id) { return mutate('events', 'DELETE', id); },
      getTimetable: function () { return collection('timetable'); },
      saveTimetable: function (entry) { return mutate('timetable', 'POST', null, entry); },
      deleteTimetable: function (id) { return mutate('timetable', 'DELETE', id); },
      getProductivity: function () {
        if (seedEnabled) return loadSeed().then(function (data) { return { data: clone(data.productivity || {}) }; });
        return ApiClient.get(endpoints.productivity);
      },
      addStudyTime: function (minutes) {
        if (seedEnabled) return $q.reject({ status: 501, message: 'Study time is stored locally by the seed mode demo.' });
        return ApiClient.post(endpoints.productivity + '/study-time', { minutes: minutes });
      },
      login: function (credentials) {
        if (!seedEnabled) return ApiClient.post(endpoints.login, credentials);
        return loadSeed().then(function (data) {
          const user = (data.users || []).find(function (item) {
            return String(item.email).toLowerCase() === String(credentials.email || '').toLowerCase()
              && item.password === credentials.password;
          });
          if (!user) return $q.reject({ status: 401, message: 'Email or password is incorrect.' });
          const safeUser = clone(user);
          delete safeUser.password;
          return { data: { user: safeUser } };
        });
      },
      register: function (payload) {
        if (!seedEnabled) return ApiClient.post(endpoints.register, payload);
        return loadSeed().then(function (data) {
          const email = String(payload.email || '').trim().toLowerCase();
          if ((data.users || []).some(function (item) { return String(item.email).toLowerCase() === email; })) {
            return $q.reject({ status: 409, message: 'An account with this email already exists. Please log in.' });
          }
          const user = Object.assign({}, payload, {
            _id: 'user_' + Date.now(),
            email: email,
            createdAt: new Date().toISOString()
          });
          data.users = data.users || [];
          data.users.push(user);
          seedData = data;
          const safeUser = clone(user);
          delete safeUser.password;
          return { data: { user: safeUser } };
        });
      }
    };
  }]);
})(window.angular);
