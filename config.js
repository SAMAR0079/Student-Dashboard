(function () {
  'use strict';

  window.StudentDashboardConfig = Object.assign({
    apiBaseUrl: '/api',
    enableSeedData: true,
    apiTimeout: 15000,
    endpoints: {
      tasks: '/tasks', subjects: '/subjects', notes: '/notes', goals: '/goals',
      events: '/events', timetable: '/timetable', productivity: '/productivity',
      login: '/auth/login', register: '/auth/register'
    }
  }, window.StudentDashboardConfig || {});
})();
